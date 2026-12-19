"""Real-time Multi-Outlet Formula 1 RSS & Atom Aggregator with Content Cleansing."""

import asyncio
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
import html
import logging
import re
import time
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
import xml.etree.ElementTree as ET
import httpx

from app.cache import cache, DualModeCache

logger = logging.getLogger(__name__)

ATOM_NS = "{http://www.w3.org/2005/Atom}"
MEDIA_NS = "http://search.yahoo.com/mrss/"
DC_NS = "http://purl.org/dc/elements/1.1/"
CONTENT_NS = "http://purl.org/rss/1.0/modules/content/"
NEWS_FRESH_SECONDS = 300
NEWS_SNAPSHOT_SECONDS = 86400
NEWS_RETRY_SECONDS = 30

DEFAULT_FEEDS: Dict[str, str] = {
    "Formula 1": "https://www.formula1.com/en/latest/all.xml",
    "Autosport": "https://www.autosport.com/rss/f1/news/",
    "Motorsport.com": "https://www.motorsport.com/rss/f1/news/",
    "The Race": "https://www.the-race.com/rss/",
    "BBC Sport": "https://feeds.bbci.co.uk/sport/formula1/rss.xml",
    "Sky Sports F1": "https://www.skysports.com/rss/12433",
    "ESPN F1": "https://www.espn.com/espn/rss/f1/news",
    "The Guardian": "https://www.theguardian.com/sport/formulaone/rss",
    "RacingNews365": "https://racingnews365.com/feed/news.xml",
    "RaceFans": "https://www.racefans.net/feed/",
    "F1i.com": "https://f1i.com/feed",
    "Motorsport Week": "https://www.motorsportweek.com/feed/",
    "PlanetF1": "https://www.planetf1.com/feed/",
    "Crash.net": "https://www.crash.net/rss/f1",
    "GPFans": "https://www.gpfans.com/en/rss.xml",
    "Total Motorsport": "https://www.total-motorsport.com/feed/",
}

SOURCE_PRIORITY: Dict[str, int] = {
    "Formula 1": 10,
    "The Race": 9,
    "Autosport": 8,
    "BBC Sport": 8,
    "ESPN F1": 8,
    "The Guardian": 8,
    "Sky Sports F1": 7,
    "Motorsport.com": 7,
    "RacingNews365": 6,
    "RaceFans": 6,
    "F1i.com": 6,
    "Motorsport Week": 6,
    "PlanetF1": 5,
    "Crash.net": 5,
    "GPFans": 5,
    "Total Motorsport": 5,
}

NON_F1_KEYWORDS = (
    "motogp",
    "moto2",
    "moto3",
    "wsbk",
    "worldsbk",
    "indycar",
    "indy 500",
    "nascar",
    "wrc",
    "rally ",
    "btcc",
    "isle of man tt",
    "supercars",
)
F1_KEYWORDS = (
    "f1",
    "formula 1",
    "formula one",
    "grand prix",
    "fia",
    "ferrari",
    "mercedes",
    "red bull",
    "mclaren",
    "aston martin",
    "alpine",
    "williams",
    "audi",
    "cadillac",
    "haas",
    "racing bulls",
    "verstappen",
    "hamilton",
    "leclerc",
    "norris",
    "piastri",
    "russell",
    "antonelli",
    "alonso",
    "sainz",
)


def _strip_html(raw_html: str) -> str:
    """Remove HTML tags, unescape entities, and strip syndication boilerplate."""
    if not raw_html:
        return ""
    text = re.sub(r"<(br|p|div|li)\b[^>]*>", " ", raw_html, flags=re.I)
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    # Remove common feed tail junk
    text = re.sub(r"Read\s+Also\s*:.*$", "", text, flags=re.I | re.S)
    text = re.sub(r"The post\s+.+?\s+appeared first on\s+.+?\.?$", "", text, flags=re.I)
    text = re.sub(r"\[\s*(?:\.\.\.|…)\s*\]$", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > 260:
        clipped = text[:257].rsplit(" ", 1)[0].rstrip(" ,;:-")
        text = f"{clipped}..."
    return text


def _clean_url(url: str) -> str:
    """Strip RSS UTM / campaign tracking query params."""
    if not url:
        return ""
    try:
        parsed = urlparse(url.strip())
        kept = [
            (k, v)
            for k, v in parse_qsl(parsed.query, keep_blank_values=False)
            if not k.lower().startswith(("utm_", "at_", "fbclid", "gclid", "ocid"))
        ]
        return urlunparse(parsed._replace(query=urlencode(kept)))
    except Exception:
        return url.strip()


def _upgrade_image_url(url: Optional[str]) -> Optional[str]:
    """Decode entities and upgrade low-res thumbnails (BBC /240/, WordPress crops) to crisp high-res images."""
    if not url:
        return None
    u = html.unescape(url).strip()
    if u.startswith("//"):
        u = f"https:{u}"
    if not u.startswith(("http://", "https://")):
        return None
    # BBC Sport thumbnail resize (/240/ -> /976/)
    u = re.sub(r"(ichef\.bbci\.co\.uk/(?:ace/)?standard/)\d+/", r"\g<1>976/", u)
    # WordPress small crop suffix (-120x120.jpg, -300x200.jpg)
    u = re.sub(r"-\d{2,4}x\d{2,4}(?=\.(?:jpg|jpeg|png|webp)(?:\?|$))", "", u, flags=re.I)
    return u


def _extract_og_image_from_html(body: str) -> Optional[str]:
    """Extract og:image or twitter:image URL from an article's HTML head."""
    if not body:
        return None
    patterns = (
        r'<meta[^>]+(?:property|name)=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\']og:image["\']',
        r'<meta[^>]+(?:property|name)=["\']twitter:image(?::src)?["\'][^>]+content=["\']([^"\']+)["\']',
        r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+(?:property|name)=["\']twitter:image(?::src)?["\']',
    )
    for pat in patterns:
        match = re.search(pat, body, flags=re.I)
        if match:
            cleaned = _upgrade_image_url(match.group(1))
            if cleaned:
                return cleaned
    return None


def _parse_datetime_utc(date_str: str) -> Tuple[float, str]:
    """Parse RFC-2822 or ISO-8601 timestamp into (unix_ts, iso_utc_string)."""
    if not date_str:
        return 0.0, ""
    s = date_str.strip()
    try:
        dt = parsedate_to_datetime(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        dt_utc = dt.astimezone(timezone.utc)
        return dt_utc.timestamp(), dt_utc.strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        pass
    try:
        iso = s.replace("Z", "+00:00")
        dt = datetime.fromisoformat(iso)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        dt_utc = dt.astimezone(timezone.utc)
        return dt_utc.timestamp(), dt_utc.strftime("%Y-%m-%dT%H:%M:%SZ")
    except Exception:
        return 0.0, ""


def _classify_category(title: str, description: str, source: str) -> str:
    """Assign an editorial Pitwall category from verified keywords."""
    blob = f"{title} {description}".lower()
    if any(k in blob for k in ("fia", "steward", "penalty", "appeal", "right of review", "regulation", "rule", "v8", "budget cap", "super licence")):
        return "Regulations"
    if any(k in blob for k in ("aerodynamic", "upgrade", "floor", "front wing", "rear wing", "power unit", "engine", "telemetry", "chassis", "tyre", "pirelli", "technical", "setup", "active aero")):
        return "Technical"
    if any(k in blob for k in ("principal", "appoint", "sign", "contract", "join", "replace", "line-up", "lineup", "switch", "transfer", "rookie", "seat", "ceo")):
        return "Transfers & Teams"
    if source == "Formula 1":
        return "Official F1"
    return "Race Reports"


def _is_f1_relevant(title: str, description: str, source: str) -> bool:
    """Filter out non-F1 series (MotoGP, IndyCar, NASCAR, WRC) from mixed motorsport feeds."""
    blob = f"{title} {description}".lower()
    if any(bad in blob for bad in NON_F1_KEYWORDS) and not any(good in blob for good in F1_KEYWORDS):
        return False
    return True


def _extract_image_from_item(item: ET.Element) -> Optional[str]:
    """Extract thumbnail URL from RSS or Atom XML elements cleanly."""
    for enc in item.findall("enclosure"):
        if enc.get("url"):
            return _upgrade_image_url(enc.get("url"))

    namespaces = {"media": MEDIA_NS, "dc": DC_NS, "content": CONTENT_NS}
    best_media_url: Optional[str] = None
    best_media_width = -1
    for tag in ("media:content", "media:thumbnail"):
        for elem in item.findall(tag, namespaces):
            candidate = elem.get("url")
            if not candidate:
                continue
            try:
                w = int(elem.get("width") or 0)
            except ValueError:
                w = 0
            if best_media_url is None or w > best_media_width:
                best_media_url = candidate
                best_media_width = w
    if best_media_url:
        return _upgrade_image_url(best_media_url)

    # Atom link rel="enclosure"
    for lnk in item.findall(f"{ATOM_NS}link"):
        if lnk.get("rel") == "enclosure" and lnk.get("href"):
            return _upgrade_image_url(lnk.get("href"))

    for tag in ("content:encoded", "description", f"{ATOM_NS}content", f"{ATOM_NS}summary"):
        elem = item.find(tag, namespaces) if ":" in tag else item.find(tag)
        if elem is not None and elem.text:
            match = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', elem.text, flags=re.I)
            if match:
                return _upgrade_image_url(match.group(1))

    return None


class RSSClient:
    """Async multi-outlet F1 RSS & Atom client with concurrent fetch, cleansing & deduplication."""

    def __init__(
        self,
        feeds: Optional[Dict[str, str]] = None,
        cache_client: Optional[DualModeCache] = None,
        timeout: float = 3.0,
    ) -> None:
        self.feeds = feeds or DEFAULT_FEEDS
        self.cache = cache_client or cache
        self.timeout = timeout
        self._client: Optional[httpx.AsyncClient] = None
        self._inflight: Dict[tuple, asyncio.Future] = {}
        self._news_refreshes: Dict[str, asyncio.Task] = {}
        self._news_retry_after: Dict[str, float] = {}

    async def _get_http_client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                timeout=httpx.Timeout(self.timeout, connect=3.0),
                limits=httpx.Limits(max_keepalive_connections=20, max_connections=30),
                headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) PitWall/2.0"},
                follow_redirects=True,
            )
        return self._client

    async def close(self) -> None:
        refreshes = list(self._news_refreshes.values())
        for task in refreshes:
            task.cancel()
        if refreshes:
            await asyncio.gather(*refreshes, return_exceptions=True)
        if self._client and not self._client.is_closed:
            await self._client.aclose()
            self._client = None

    async def __aenter__(self) -> "RSSClient":
        await self._get_http_client()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb) -> None:
        await self.close()

    async def _enrich_article_metadata(
        self, articles: List[Dict[str, Any]], source_name: str = ""
    ) -> None:
        """Fetch og:image (and publish time for official F1) when feeds omit enclosures (30m cached)."""
        candidates = [
            art
            for art in articles[:8]
            if not art.get("thumbnail_url")
            or (source_name == "Formula 1" and not art.get("pub_date"))
        ]
        if not candidates:
            return

        client = await self._get_http_client()
        sem = asyncio.Semaphore(6)

        async def enrich_one(art: Dict[str, Any]) -> None:
            url = art.get("link")
            if not url or not url.startswith("http"):
                return
            meta_key = f"rss:v3:ogmeta:{url}"
            cached_meta = await self.cache.get(meta_key)
            if isinstance(cached_meta, dict):
                if cached_meta.get("thumbnail_url") and not art.get("thumbnail_url"):
                    art["thumbnail_url"] = cached_meta["thumbnail_url"]
                    art["image_url"] = cached_meta["thumbnail_url"]
                if cached_meta.get("pub_date") and not art.get("pub_date"):
                    art["pub_date"] = cached_meta["pub_date"]
                    art["pubDate"] = cached_meta["pub_date"]
                    art["_ts"] = cached_meta.get("_ts", 0.0)
                return

            async with sem:
                try:
                    resp = await client.get(url, timeout=2.5)
                    if resp.status_code != 200:
                        return
                    body = resp.text[:524288]
                    img = _extract_og_image_from_html(body)
                    ts, iso_dt = (0.0, "")
                    if not art.get("pub_date"):
                        dt_m = re.search(
                            r'(?:datePublished|publishedTime|article:published_time)[^0-9]{1,40}'
                            r'(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))',
                            html.unescape(body),
                        )
                        if dt_m:
                            ts, iso_dt = _parse_datetime_utc(dt_m.group(1))

                    meta = {"thumbnail_url": img, "pub_date": iso_dt, "_ts": ts}
                    await self.cache.set(meta_key, meta, ttl=21600)
                    if img and not art.get("thumbnail_url"):
                        art["thumbnail_url"] = img
                        art["image_url"] = img
                    if iso_dt and not art.get("pub_date"):
                        art["pub_date"] = iso_dt
                        art["pubDate"] = iso_dt
                        art["_ts"] = ts
                except Exception:
                    pass

        await asyncio.gather(*(enrich_one(article) for article in candidates))

    async def _enrich_f1_official(self, articles: List[Dict[str, Any]]) -> None:
        """Backwards-compatible wrapper for Formula 1 article metadata enrichment."""
        await self._enrich_article_metadata(articles, source_name="Formula 1")

    async def fetch_feed(
        self, source_name: str, url: str, force_refresh: bool = False
    ) -> List[Dict[str, Any]]:
        """Fetch, parse, and cleanse a single RSS/Atom feed with 5-minute TTL & coalescing."""
        cache_key = f"rss:v5:feed:{source_name}"
        if not force_refresh:
            cached = await self.cache.get(cache_key)
            if cached is not None and isinstance(cached, list):
                return cached

        loop = asyncio.get_running_loop()
        flight_key = (id(loop), f"{cache_key}:{int(force_refresh)}")
        inflight = self._inflight.get(flight_key)
        if inflight is not None and not inflight.done():
            return await asyncio.shield(inflight)

        fut: asyncio.Future = loop.create_future()
        self._inflight[flight_key] = fut
        try:
            async with asyncio.timeout(self.timeout):
                client = await self._get_http_client()
                response = await client.get(url)
                response.raise_for_status()
            articles = self.parse_feed_xml(response.text, source_name)
            if articles:
                try:
                    async with asyncio.timeout(1.0):
                        await self._enrich_article_metadata(articles, source_name=source_name)
                except TimeoutError:
                    pass
            await self.cache.set(cache_key, articles, ttl=300)
            if not fut.done():
                fut.set_result(articles)
            return articles
        except asyncio.CancelledError:
            fut.cancel()
            raise
        except Exception as exc:
            logger.warning(f"Error fetching RSS feed from {source_name} ({url}): {exc}")
            if not fut.done():
                fut.set_result([])
            return []
        finally:
            self._inflight.pop(flight_key, None)

    def parse_feed_xml(self, xml_content: str, source_name: str) -> List[Dict[str, Any]]:
        """Parse RSS 2.0 or Atom XML string into cleansed, normalized article dicts."""
        articles: List[Dict[str, Any]] = []
        try:
            root = ET.fromstring(xml_content.strip())
        except Exception as exc:
            logger.warning(f"Failed to parse XML for {source_name}: {exc}")
            return articles

        is_atom = root.tag == f"{ATOM_NS}feed" or root.tag.endswith("}feed")
        ns = {"dc": DC_NS, "content": CONTENT_NS}

        if is_atom:
            entries = root.findall(f"{ATOM_NS}entry")
            for elem in entries[:30]:
                t_el = elem.find(f"{ATOM_NS}title")
                title = _strip_html(t_el.text if t_el is not None and t_el.text else "")
                if not title:
                    continue

                link = ""
                for l_el in elem.findall(f"{ATOM_NS}link"):
                    rel = l_el.get("rel", "alternate")
                    if rel == "alternate" and l_el.get("href"):
                        link = _clean_url(l_el.get("href", ""))
                        break
                if not link:
                    l_el = elem.find(f"{ATOM_NS}link")
                    if l_el is not None and l_el.get("href"):
                        link = _clean_url(l_el.get("href", ""))

                desc_el = elem.find(f"{ATOM_NS}summary")
                if desc_el is None or not desc_el.text:
                    desc_el = elem.find(f"{ATOM_NS}content")
                clean_desc = _strip_html(desc_el.text if desc_el is not None and desc_el.text else "")

                pub_el = elem.find(f"{ATOM_NS}published")
                raw_pub = pub_el.text.strip() if pub_el is not None and pub_el.text else ""
                ts, iso_pub = _parse_datetime_utc(raw_pub)

                auth_el = elem.find(f"{ATOM_NS}author/{ATOM_NS}name")
                author = auth_el.text.strip() if auth_el is not None and auth_el.text else None
                image_url = _extract_image_from_item(elem)

                if not _is_f1_relevant(title, clean_desc, source_name):
                    continue

                articles.append(
                    {
                        "title": title,
                        "description": clean_desc or title,
                        "link": link,
                        "pubDate": iso_pub,
                        "pub_date": iso_pub,
                        "_ts": ts,
                        "source": source_name,
                        "category": _classify_category(title, clean_desc, source_name),
                        "author": author,
                        "image_url": image_url,
                        "thumbnail_url": image_url,
                    }
                )
            return articles

        channel = root.find("channel")
        items = channel.findall("item") if channel is not None else root.findall(".//item")

        for item in items[:30]:
            title_elem = item.find("title")
            link_elem = item.find("link")
            desc_elem = item.find("description")
            pub_date_elem = item.find("pubDate")
            creator_elem = item.find("dc:creator", ns)

            title = _strip_html(title_elem.text) if title_elem is not None and title_elem.text else "Untitled"
            link = _clean_url(link_elem.text) if link_elem is not None and link_elem.text else ""
            raw_desc = desc_elem.text if desc_elem is not None and desc_elem.text else ""
            clean_desc = _strip_html(raw_desc)
            if not clean_desc:
                enc_elem = item.find("content:encoded", ns)
                if enc_elem is not None and enc_elem.text:
                    clean_desc = _strip_html(enc_elem.text)

            raw_pub = pub_date_elem.text.strip() if pub_date_elem is not None and pub_date_elem.text else ""
            ts, iso_pub = _parse_datetime_utc(raw_pub)
            author = creator_elem.text.strip() if creator_elem is not None and creator_elem.text else None
            image_url = _extract_image_from_item(item)

            if not _is_f1_relevant(title, clean_desc, source_name):
                continue

            articles.append(
                {
                    "title": title,
                    "description": clean_desc or title,
                    "link": link,
                    "pubDate": iso_pub,
                    "pub_date": iso_pub,
                    "_ts": ts,
                    "source": source_name,
                    "category": _classify_category(title, clean_desc, source_name),
                    "author": author,
                    "image_url": image_url,
                    "thumbnail_url": image_url,
                }
            )

        return articles

    @staticmethod
    def _published_articles(articles: List[Dict[str, Any]], limit: int) -> List[Dict[str, Any]]:
        # Some feeds send scheduled stories early. Keep them in the snapshot so
        # they become visible on time, without displacing published stories.
        now = time.time()
        return [article for article in articles if (article.get("_ts") or 0) <= now][:limit]

    async def get_news(
        self,
        limit: int = 30,
        source: str = "all",
        force_refresh: bool = False,
    ) -> List[Dict[str, Any]]:
        """Serve the latest available snapshot while refreshing expired headlines."""
        source = source.lower()
        if source != "all" and not any(name.lower() == source for name in self.feeds):
            return []

        key = f"rss:v7:agg:{source}"
        now = time.time()
        snapshot = await self.cache.get(key) or {}
        articles = snapshot.get("articles", [])
        if not force_refresh and (
            now - snapshot.get("timestamp", 0) < NEWS_FRESH_SECONDS
            or now < self._news_retry_after.get(key, 0)
        ):
            return self._published_articles(articles, limit)

        refresh = self._news_refreshes.get(key)
        if refresh is None:
            refresh = asyncio.create_task(self._refresh_news(key, source, force_refresh))
            self._news_refreshes[key] = refresh

        if articles and not force_refresh:
            return self._published_articles(articles, limit)
        return self._published_articles(await asyncio.shield(refresh), limit)

    async def get_news_refresh_time(self, source: str) -> Optional[str]:
        snapshot = await self.cache.get(f"rss:v7:agg:{source.lower()}") or {}
        return snapshot.get("refreshed_at")

    async def _refresh_news(
        self, key: str, source: str, force_refresh: bool,
    ) -> List[Dict[str, Any]]:
        try:
            articles = await self._collect_news(source, force_refresh)
            if articles:
                refreshed_at = datetime.now(timezone.utc)
                await self.cache.set(
                    key,
                    {
                        "articles": articles,
                        "refreshed_at": refreshed_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
                        "timestamp": refreshed_at.timestamp(),
                    },
                    ttl=NEWS_SNAPSHOT_SECONDS,
                )
                self._news_retry_after.pop(key, None)
                return articles
        except Exception as exc:
            logger.warning("Error refreshing RSS headlines: %s", exc)
        finally:
            self._news_refreshes.pop(key, None)
        self._news_retry_after[key] = time.time() + NEWS_RETRY_SECONDS
        return []

    async def _collect_news(self, source: str, force_refresh: bool) -> List[Dict[str, Any]]:
        all_articles: List[Dict[str, Any]] = []

        if source != "all":
            matched = next((k for k in self.feeds if k.lower() == source.lower()), None)
            if matched:
                all_articles = await self.fetch_feed(matched, self.feeds[matched], force_refresh=force_refresh)
        else:
            results = await asyncio.gather(
                *(
                    self.fetch_feed(src_name, feed_url, force_refresh=force_refresh)
                    for src_name, feed_url in self.feeds.items()
                )
            )
            for feed_items in results:
                all_articles.extend(feed_items)

        # Normalize timestamp for sorting
        for art in all_articles:
            if not art.get("_ts"):
                ts, iso_pub = _parse_datetime_utc(art.get("pub_date") or art.get("pubDate") or "")
                art["_ts"] = ts
                if iso_pub:
                    art["pub_date"] = iso_pub

        # Sort newest first; break ties using editorial priority & presence of thumbnail
        all_articles.sort(
            key=lambda a: (
                a.get("_ts", 0.0),
                1 if a.get("thumbnail_url") else 0,
                SOURCE_PRIORITY.get(a.get("source", ""), 1),
            ),
            reverse=True,
        )

        # Deduplicate identical links or near-identical syndicated titles
        deduped: List[Dict[str, Any]] = []
        seen_links = set()
        seen_titles = set()
        for art in all_articles:
            link_key = (art.get("link") or "").lower().rstrip("/")
            title_norm = re.sub(r"[^a-z0-9]+", " ", (art.get("title") or "").lower()).strip()
            title_sig = " ".join(title_norm.split()[:8])
            if link_key and link_key in seen_links:
                continue
            if title_sig and title_sig in seen_titles:
                continue
            if link_key:
                seen_links.add(link_key)
            if title_sig:
                seen_titles.add(title_sig)
            deduped.append(art)

        return deduped


rss_client = RSSClient()
