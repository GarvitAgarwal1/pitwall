"""Compatibility re-export shim for app.core.cache."""

from app.core.cache import (
    CacheBackend,
    DualModeCache,
    InMemoryCache,
    SQLiteCacheBackend,
    cache,
    clear,
    delete,
    get,
    set,
)

__all__ = [
    "CacheBackend",
    "DualModeCache",
    "InMemoryCache",
    "SQLiteCacheBackend",
    "cache",
    "clear",
    "delete",
    "get",
    "set",
]
