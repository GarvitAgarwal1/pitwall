"""Shared Upstream LiveHub Collector & Pub/Sub Broadcaster for WebSocket/SSE Clients."""

from __future__ import annotations

import asyncio
from datetime import datetime, timezone
import logging
from typing import Any, Dict, Set

from app.services.replay_engine import replay_engine

logger = logging.getLogger(__name__)


class LiveHub:
    """
    Single-collector pub/sub broadcast hub.
    Multiple WebSocket or SSE clients watching the same session_key share
    a single periodic collector loop to prevent upstream rate-limit exhaustion.
    """

    def __init__(self, poll_interval_sec: float = 5.0) -> None:
        self.poll_interval_sec = poll_interval_sec
        self._subscribers: Dict[int, Set[asyncio.Queue]] = {}
        self._tasks: Dict[int, asyncio.Task] = {}
        self._latest_frames: Dict[int, Dict[str, Any]] = {}
        self._lock = asyncio.Lock()

    async def subscribe(self, session_key: int) -> asyncio.Queue:
        queue: asyncio.Queue = asyncio.Queue(maxsize=16)
        async with self._lock:
            if session_key not in self._subscribers:
                self._subscribers[session_key] = set()
            self._subscribers[session_key].add(queue)

            if session_key in self._latest_frames:
                await queue.put(self._latest_frames[session_key])

            if session_key not in self._tasks or self._tasks[session_key].done():
                self._tasks[session_key] = asyncio.create_task(
                    self._collect_loop(session_key)
                )
        return queue

    async def unsubscribe(self, session_key: int, queue: asyncio.Queue) -> None:
        async with self._lock:
            subs = self._subscribers.get(session_key)
            if subs and queue in subs:
                subs.remove(queue)
            if not subs:
                self._subscribers.pop(session_key, None)
                task = self._tasks.pop(session_key, None)
                if task and not task.done():
                    task.cancel()

    async def _collect_loop(self, session_key: int) -> None:
        lap_cursor = 18
        phase = 0.0
        logger.info("LiveHub collector started for session_key=%s", session_key)
        try:
            while True:
                async with self._lock:
                    subs = list(self._subscribers.get(session_key, ()))
                if not subs:
                    break

                frame = await replay_engine.get_replay_frame(
                    session_key=session_key,
                    lap=lap_cursor,
                    phase=phase,
                )
                frame["collected_at"] = datetime.now(timezone.utc).isoformat()
                self._latest_frames[session_key] = frame

                for q in subs:
                    if q.full():
                        try:
                            q.get_nowait()
                        except asyncio.QueueEmpty:
                            pass
                    await q.put(frame)

                phase = (phase + 0.08) % 1.0
                if phase < 0.08:
                    lap_cursor = 1 if lap_cursor >= 58 else lap_cursor + 1

                await asyncio.sleep(self.poll_interval_sec)
        except asyncio.CancelledError:
            logger.info("LiveHub collector stopped for session_key=%s", session_key)
        except Exception as exc:
            logger.warning("LiveHub collector error for session_key=%s: %s", session_key, exc)

    def active_subscriber_count(self, session_key: int) -> int:
        return len(self._subscribers.get(session_key, set()))


live_hub = LiveHub(poll_interval_sec=4.0)
