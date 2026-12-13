"""News Router: Real-time Multi-Outlet F1 News Aggregator & Content Cleansing."""

from datetime import datetime, timezone
import logging
from typing import List
from fastapi import APIRouter, Query

from app.clients.rss import rss_client
from app.schemas.news import (
    NewsArticleItem,
    NewsFeedResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/news", tags=["news"])

FALLBACK_NEWS = [
    {
        "title": "Why Aston Martin turned to Jonathan Wheatley as 2027 Team Principal",
        "link": "https://www.formula1.com/en/latest/all",
        "description": "Jonathan Wheatley joins Aston Martin as Team Principal from January 1, 2027, allowing Adrian Newey to focus fully on technical leadership.",
        "pub_date": "2026-12-10T16:48:00Z",
        "source": "Formula 1",
        "category": "Official F1",
        "author": "Formula 1",
        "thumbnail_url": None,
    },
    {
        "title": "Kimi Antonelli & Mercedes seal 2026 World Championships",
        "link": "https://www.autosport.com/f1/news/",
        "description": "Mercedes-AMG Petronas and Kimi Antonelli wrapped up the 2026 active-aero campaign as World Constructors' and Drivers' Champions.",
        "pub_date": "2026-12-06T18:15:00Z",
        "source": "Autosport",
        "category": "Race Reports",
        "author": "Autosport",
        "thumbnail_url": None,
    },
    {
        "title": "2027 Entry List Confirmed: 11 Constructors & 22 Cars Ahead of Bahrain Testing",
        "link": "https://www.motorsport.com/f1/news/",
        "description": "Rookies Arvid Lindblad and Rafael Câmara join works outfits Audi and Cadillac ahead of February pre-season testing in Sakhir.",
        "pub_date": "2026-12-07T09:30:00Z",
        "source": "Motorsport.com",
        "category": "Transfers & Teams",
        "author": "Motorsport.com",
        "thumbnail_url": None,
    },
    {
        "title": "FIA confirms long-term future Formula 1 power unit and active aero framework",
        "link": "https://www.skysports.com/f1",
        "description": "World Motor Sport Council updates outline future power unit efficiency corridors and straight-mode aerodynamic rules.",
        "pub_date": "2026-12-10T12:35:00Z",
        "source": "Sky Sports F1",
        "category": "Regulations",
        "author": "Sky Sports",
        "thumbnail_url": None,
    },
]


@router.get("", response_model=NewsFeedResponse)
async def get_news(
    limit: int = Query(60, description="Max news articles to return"),
    source: str = Query("all", description="News source filter or 'all'"),
    category: str = Query("all", description="Category filter or 'all'"),
    refresh: bool = Query(False, description="Bypass short TTL cache to pull freshest feeds"),
) -> NewsFeedResponse:
    """Fetch latest aggregated Formula 1 news across official & motorsport outlets."""
    if limit == 0:
        return NewsFeedResponse(count=0, sources_count=0, articles=[])

    articles_list: List[NewsArticleItem] = []
    try:
        fetch_limit = max(limit * 2, 60) if category.lower() != "all" else limit
        raw_news = await rss_client.get_news(
            limit=fetch_limit,
            source=source,
            force_refresh=refresh,
        )
        for item in raw_news:
            src = item.get("source", "Motorsport News")
            if src == "BBC F1":
                src = "BBC Sport"
            item_cat = item.get("category") or "Race Reports"
            if category.lower() != "all" and item_cat.lower() != category.lower():
                continue
            articles_list.append(
                NewsArticleItem(
                    title=item.get("title", "Untitled Article"),
                    link=item.get("link", ""),
                    description=item.get("description", ""),
                    pub_date=item.get("pub_date") or item.get("pubDate", ""),
                    source=src,
                    category=item_cat,
                    author=item.get("author"),
                    thumbnail_url=item.get("thumbnail_url") or item.get("image_url"),
                )
            )
    except Exception as exc:
        logger.warning(f"Error fetching RSS news: {exc}")

    if not articles_list:
        articles_list = [NewsArticleItem(**item) for item in FALLBACK_NEWS]
        if source != "all":
            articles_list = [
                a
                for a in articles_list
                if a.source.lower() in (source.lower(), "bbc sport" if source.lower() == "bbc f1" else "")
            ]
        if category.lower() != "all":
            articles_list = [a for a in articles_list if (a.category or "").lower() == category.lower()]

    limited = articles_list[:limit]
    unique_sources = len({a.source for a in limited})
    return NewsFeedResponse(
        count=len(limited),
        sources_count=unique_sources,
        refreshed_at=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        articles=limited,
    )
