"""Abstract Multi-Backend Cache Layer (In-Memory, SQLite Persistent, Redis)."""

from __future__ import annotations

import asyncio
from collections import OrderedDict
import json
import logging
import time
from abc import ABC, abstractmethod
from datetime import datetime, timedelta, timezone
from typing import Any, Optional
import redis.asyncio as aioredis
from sqlalchemy import delete as sql_delete, select

from app.core.config import settings
from app.core.database import async_session_maker

logger = logging.getLogger(__name__)


class CacheBackend(ABC):
    """Abstract interface implemented by all Pitwall cache providers."""

    backend_name: str = "abstract"

    @abstractmethod
    async def get(self, key: str) -> Optional[Any]:
        raise NotImplementedError

    @abstractmethod
    async def set(self, key: str, value: Any, ttl: int = 300) -> bool:
        raise NotImplementedError

    @abstractmethod
    async def delete(self, key: str) -> bool:
        raise NotImplementedError

    @abstractmethod
    async def clear(self) -> bool:
        raise NotImplementedError


class InMemoryCache(CacheBackend):
    """Fast async-safe bounded LRU + TTL dictionary cache."""

    backend_name = "memory"

    def __init__(self, maxsize: int = 1024) -> None:
        self._store: OrderedDict[str, tuple[Any, float]] = OrderedDict()
        self._maxsize = max(64, maxsize)
        self._lock = asyncio.Lock()

    async def get(self, key: str) -> Optional[Any]:
        async with self._lock:
            entry = self._store.get(key)
            if not entry:
                return None
            val, expire_at = entry
            if time.time() > expire_at:
                del self._store[key]
                return None
            self._store.move_to_end(key)
            return val

    async def set(self, key: str, value: Any, ttl: int = 300) -> bool:
        async with self._lock:
            expire_at = time.time() + max(0, ttl)
            self._store[key] = (value, expire_at)
            self._store.move_to_end(key)
            while len(self._store) > self._maxsize:
                self._store.popitem(last=False)
            return True

    async def delete(self, key: str) -> bool:
        async with self._lock:
            return bool(self._store.pop(key, None) is not None)

    async def clear(self) -> bool:
        async with self._lock:
            self._store.clear()
            return True


class SQLiteCacheBackend(CacheBackend):
    """Two-tier cache: L1 InMemory + L2 persistent DB CacheEntry table (PostgreSQL/SQLite compatible)."""

    backend_name = "sqlite"

    def __init__(self) -> None:
        self._l1 = InMemoryCache()

    async def get(self, key: str) -> Optional[Any]:
        val = await self._l1.get(key)
        if val is not None:
            return val

        try:
            from app.models.models import CacheEntry

            async with async_session_maker() as session:
                stmt = select(CacheEntry).where(CacheEntry.key == key)
                row = (await session.execute(stmt)).scalar_one_or_none()
                if not row:
                    return None

                expires_at = row.expires_at
                if expires_at.tzinfo is None:
                    expires_at = expires_at.replace(tzinfo=timezone.utc)

                now = datetime.now(timezone.utc)
                if now > expires_at:
                    await session.execute(sql_delete(CacheEntry).where(CacheEntry.key == key))
                    await session.commit()
                    return None

                try:
                    parsed = json.loads(row.value)
                except Exception:
                    parsed = row.value

                remaining_ttl = max(1, int((expires_at - now).total_seconds()))
                await self._l1.set(key, parsed, ttl=min(remaining_ttl, 86400))
                return parsed
        except Exception as exc:
            logger.debug("L2 DB cache GET bypassed for '%s': %s", key, exc)
            return None

    async def set(self, key: str, value: Any, ttl: int = 300) -> bool:
        await self._l1.set(key, value, ttl=ttl)
        try:
            from app.models.models import CacheEntry

            serialized = json.dumps(value)
            expires_at = datetime.now(timezone.utc) + timedelta(seconds=max(1, ttl))
            async with async_session_maker() as session:
                existing = (
                    await session.execute(select(CacheEntry).where(CacheEntry.key == key))
                ).scalar_one_or_none()
                if existing:
                    existing.value = serialized
                    existing.expires_at = expires_at
                else:
                    session.add(CacheEntry(key=key, value=serialized, expires_at=expires_at))
                await session.commit()
            return True
        except Exception as exc:
            logger.debug("L2 DB cache SET bypassed for '%s': %s", key, exc)
            return True

    async def delete(self, key: str) -> bool:
        deleted_l1 = await self._l1.delete(key)
        try:
            from app.models.models import CacheEntry

            async with async_session_maker() as session:
                await session.execute(sql_delete(CacheEntry).where(CacheEntry.key == key))
                await session.commit()
            return True
        except Exception:
            return deleted_l1

    async def clear(self) -> bool:
        await self._l1.clear()
        try:
            from app.models.models import CacheEntry

            async with async_session_maker() as session:
                await session.execute(sql_delete(CacheEntry))
                await session.commit()
        except Exception:
            pass
        return True


class DualModeCache(CacheBackend):
    """
    Production cache router supporting Redis (when configured & reachable)
    with seamless fallback to SQLite L2 or InMemoryCache.
    """

    def __init__(
        self,
        redis_url: Optional[str] = None,
        backend_preference: Optional[str] = None,
    ) -> None:
        self.redis_url = redis_url or settings.REDIS_URL
        self.backend_preference = (backend_preference or settings.CACHE_BACKEND or "sqlite").lower()
        self._redis_client: Optional[aioredis.Redis] = None
        self._in_memory = InMemoryCache()
        self._sqlite_l2 = SQLiteCacheBackend()
        self._redis_available: Optional[bool] = None if self.backend_preference == "redis" else False
        self._init_lock = asyncio.Lock()

    @property
    def backend_name(self) -> str:
        if self._redis_available is True:
            return "redis"
        if self.backend_preference == "sqlite":
            return "sqlite"
        return "memory"

    async def _get_redis(self) -> Optional[aioredis.Redis]:
        if self.backend_preference != "redis" or self._redis_available is False:
            return None

        if self._redis_client is not None and self._redis_available is True:
            return self._redis_client

        async with self._init_lock:
            if self._redis_available is False:
                return None
            if self._redis_client is not None and self._redis_available is True:
                return self._redis_client

            try:
                client = aioredis.from_url(
                    self.redis_url,
                    socket_timeout=1.0,
                    socket_connect_timeout=1.0,
                    decode_responses=True,
                )
                await client.ping()
                self._redis_client = client
                self._redis_available = True
                logger.info("Connected to Redis cache at %s", self.redis_url)
                return self._redis_client
            except Exception as exc:
                logger.warning(
                    "Redis unavailable at %s (%s). Falling back to local cache.",
                    self.redis_url,
                    exc,
                )
                self._redis_available = False
                self._redis_client = None
                return None

    async def get(self, key: str) -> Optional[Any]:
        client = await self._get_redis()
        if client is not None:
            try:
                raw = await client.get(key)
                if raw is None:
                    return None
                try:
                    return json.loads(raw)
                except Exception:
                    return raw
            except Exception as exc:
                logger.warning("Redis GET failed (%s). Falling back.", exc)
                self._redis_available = False

        if self.backend_preference == "sqlite":
            return await self._sqlite_l2.get(key)
        return await self._in_memory.get(key)

    async def set(self, key: str, value: Any, ttl: int = 300) -> bool:
        client = await self._get_redis()
        if client is not None:
            try:
                try:
                    serialized = json.dumps(value)
                except Exception:
                    serialized = str(value)
                await client.set(key, serialized, ex=ttl)
                return True
            except Exception as exc:
                logger.warning("Redis SET failed (%s). Falling back.", exc)
                self._redis_available = False

        if self.backend_preference == "sqlite":
            return await self._sqlite_l2.set(key, value, ttl=ttl)
        return await self._in_memory.set(key, value, ttl=ttl)

    async def delete(self, key: str) -> bool:
        client = await self._get_redis()
        if client is not None:
            try:
                await client.delete(key)
                await self._in_memory.delete(key)
                return True
            except Exception:
                self._redis_available = False

        if self.backend_preference == "sqlite":
            return await self._sqlite_l2.delete(key)
        return await self._in_memory.delete(key)

    async def clear(self) -> bool:
        client = await self._get_redis()
        if client is not None:
            try:
                await client.flushdb()
                await self._in_memory.clear()
                return True
            except Exception:
                self._redis_available = False

        if self.backend_preference == "sqlite":
            return await self._sqlite_l2.clear()
        return await self._in_memory.clear()


cache = DualModeCache()


async def get(key: str) -> Optional[Any]:
    return await cache.get(key)


async def set(key: str, value: Any, ttl: int = 300) -> bool:
    return await cache.set(key, value, ttl=ttl)


async def delete(key: str) -> bool:
    return await cache.delete(key)


async def clear() -> bool:
    return await cache.clear()
