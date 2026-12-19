"""SQLAlchemy 2.0 Async Database Engine, WAL Pragmas & Dependency Management."""

from __future__ import annotations

import logging
from typing import Any, AsyncGenerator, Tuple
from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import DATA_DIR, DEFAULT_SQLITE_URL, settings

logger = logging.getLogger(__name__)


class Base(DeclarativeBase):
    """Declarative base shared by all Pitwall ORM models and Alembic."""


def _attach_sqlite_pragmas(eng: AsyncEngine) -> None:
    """Configure SQLite WAL mode and foreign key enforcement on every DBAPI connection."""
    @event.listens_for(eng.sync_engine, "connect")
    def _set_sqlite_pragma(dbapi_connection: Any, _connection_record: Any) -> None:
        cursor = dbapi_connection.cursor()
        try:
            if settings.SQLITE_WAL_MODE:
                cursor.execute("PRAGMA journal_mode=WAL;")
            cursor.execute("PRAGMA foreign_keys=ON;")
            cursor.execute("PRAGMA synchronous=NORMAL;")
            cursor.execute("PRAGMA busy_timeout=5000;")
        finally:
            cursor.close()


def _create_engine_and_sessionmaker(
    url: str,
) -> Tuple[AsyncEngine, async_sessionmaker[AsyncSession]]:
    is_sqlite = url.startswith("sqlite")
    if is_sqlite:
        DATA_DIR.mkdir(parents=True, exist_ok=True)
    connect_args = {"check_same_thread": False} if is_sqlite else {}

    eng = create_async_engine(
        url,
        echo=settings.DEBUG,
        connect_args=connect_args,
        pool_pre_ping=True,
    )
    if is_sqlite:
        _attach_sqlite_pragmas(eng)

    sm = async_sessionmaker(
        eng,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
    )
    return eng, sm


def _create_initial_engine() -> Tuple[AsyncEngine, async_sessionmaker[AsyncSession]]:
    url = settings.DATABASE_URL
    try:
        return _create_engine_and_sessionmaker(url)
    except Exception as exc:
        logger.warning(
            "Failed to create engine for '%s': %s. Falling back to anchored SQLite.",
            url,
            exc,
        )
        return _create_engine_and_sessionmaker(DEFAULT_SQLITE_URL)


engine, async_session_maker = _create_initial_engine()


async def fallback_to_sqlite() -> None:
    """Explicitly switch engine and sessionmaker to anchored local SQLite."""
    global engine, async_session_maker
    if str(engine.url).startswith("sqlite"):
        return
    logger.warning("Switching from %s to anchored SQLite: %s", engine.url, DEFAULT_SQLITE_URL)
    await engine.dispose()
    engine, async_session_maker = _create_engine_and_sessionmaker(DEFAULT_SQLITE_URL)


async def init_db() -> None:
    """
    Verify DB connectivity on startup.
    Schema creation is managed by Alembic migrations; only runs create_all()
    if AUTO_CREATE_TABLES=true.
    """
    global engine, async_session_maker
    try:
        async with engine.begin() as conn:
            await conn.execute(text("SELECT 1"))
            if settings.AUTO_CREATE_TABLES:
                await conn.run_sync(Base.metadata.create_all)
            elif settings.CACHE_BACKEND == "sqlite" and conn.dialect.name == "sqlite":
                table = await conn.scalar(text("SELECT name FROM sqlite_master WHERE type='table' AND name='cache_entries'"))
                if not table:
                    logger.warning("Persistent cache unavailable. Run python -m alembic upgrade head in the backend directory.")
        logger.info("Database ready on %s", engine.url)
    except Exception as exc:
        logger.warning(
            "Database connection failed on %s (%s). Falling back to anchored SQLite...",
            engine.url,
            exc,
        )
        await fallback_to_sqlite()
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Fallback SQLite database ready on %s", engine.url)


async def check_db_health() -> Tuple[bool, str]:
    """Execute lightweight health probe against active database."""
    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
        return True, "sqlite" if str(engine.url).startswith("sqlite") else "postgresql"
    except Exception as exc:
        logger.error("Database health check failed: %s", exc)
        return False, str(exc)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """FastAPI dependency yielding a scoped async SQLAlchemy session."""
    global engine, async_session_maker
    try:
        async with async_session_maker() as session:
            try:
                yield session
                await session.commit()
            except Exception:
                await session.rollback()
                raise
    except Exception as exc:
        if not str(engine.url).startswith("sqlite"):
            logger.warning("Session failed (%s). Retrying with anchored SQLite...", exc)
            await fallback_to_sqlite()
            async with async_session_maker() as session:
                try:
                    yield session
                    await session.commit()
                except Exception:
                    await session.rollback()
                    raise
        else:
            raise
