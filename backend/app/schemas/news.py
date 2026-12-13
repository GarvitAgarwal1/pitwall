"""Pydantic v2 schemas for Aggregated F1 News Feed."""

from typing import List, Optional
from pydantic import BaseModel


class NewsArticleItem(BaseModel):
    title: str
    link: str
    description: str
    pub_date: str
    source: str
    category: Optional[str] = "Race Reports"
    author: Optional[str] = None
    thumbnail_url: Optional[str] = None


class NewsFeedResponse(BaseModel):
    count: int
    sources_count: int = 0
    refreshed_at: Optional[str] = None
    articles: List[NewsArticleItem]
