"""News Router: Real-time Multi-Outlet F1 News Aggregator & Content Cleansing."""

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
    feed_available = False
    refreshed_at = None
    try:
        fetch_limit = max(limit * 2, 60) if category.lower() != "all" else limit
        raw_news = await rss_client.get_news(
            limit=fetch_limit,
            source=source,
            force_refresh=refresh,
        )
        feed_available = bool(raw_news)
        if feed_available:
            refreshed_at = await rss_client.get_news_refresh_time(source)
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

    limited = articles_list[:limit]
    unique_sources = len({a.source for a in limited})
    return NewsFeedResponse(
        count=len(limited),
        sources_count=unique_sources,
        status="available" if feed_available else "unavailable",
        refreshed_at=refreshed_at,
        articles=limited,
    )
