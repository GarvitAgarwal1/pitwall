"""Compatibility re-export shim for app.core.database."""

from app.core.config import DEFAULT_SQLITE_URL
from app.core.database import (
    Base,
    async_session_maker,
    check_db_health,
    engine,
    fallback_to_sqlite,
    get_db,
    init_db,
)

__all__ = [
    "Base",
    "DEFAULT_SQLITE_URL",
    "async_session_maker",
    "check_db_health",
    "engine",
    "fallback_to_sqlite",
    "get_db",
    "init_db",
]
