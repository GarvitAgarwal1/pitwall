"""Live Timing v1 endpoints: REST snapshots + SSE & WebSocket LiveHub streaming."""

import asyncio
import json
import logging
from typing import Optional
from fastapi import APIRouter, Path, Query, WebSocket, WebSocketDisconnect
from fastapi.responses import StreamingResponse

from app.schemas.live import LiveRaceControlResponse, LiveTimingResponse
from app.services.live_hub import live_hub
from app.services.replay_engine import replay_engine

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/live", tags=["live"])


@router.get("/timing/{session_key}", response_model=LiveTimingResponse)
async def get_live_timing(
    session_key: int = Path(...),
    simulated_lap: Optional[int] = Query(None),
    timestamp: Optional[str] = Query(None),
) -> LiveTimingResponse:
    data = await replay_engine.get_live_timing(session_key=session_key, simulated_lap=simulated_lap)
    return LiveTimingResponse(**data)


@router.get("/race-control/{session_key}", response_model=LiveRaceControlResponse)
async def get_live_race_control(
    session_key: int = Path(...),
    simulated_lap: Optional[int] = Query(None),
) -> LiveRaceControlResponse:
    data = await replay_engine.get_race_control(session_key=session_key, simulated_lap=simulated_lap)
    return LiveRaceControlResponse(**data)


@router.get("/frame/{session_key}")
async def get_live_frame(
    session_key: int = Path(...),
    lap: int = Query(25, ge=1, le=80),
    phase: float = Query(0.0, ge=0.0, le=1.0),
):
    """Unified single-request frame (Timing + TrackMap + Race Control + Radio)."""
    return await replay_engine.get_replay_frame(session_key=session_key, lap=lap, phase=phase)


@router.get("/stream/{session_key}")
async def stream_live_sse(session_key: int = Path(...)):
    """Server-Sent Events (SSE) stream backed by shared LiveHub collector."""

    async def event_generator():
        queue = await live_hub.subscribe(session_key)
        try:
            while True:
                frame = await asyncio.wait_for(queue.get(), timeout=15.0)
                yield f"data: {json.dumps(frame)}\n\n"
        except asyncio.TimeoutError:
            yield ": keepalive\n\n"
        except asyncio.CancelledError:
            pass
        finally:
            await live_hub.unsubscribe(session_key, queue)

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.websocket("/ws/{session_key}")
async def websocket_live_feed(websocket: WebSocket, session_key: int):
    """WebSocket real-time telemetry feed backed by shared LiveHub collector."""
    await websocket.accept()
    queue = await live_hub.subscribe(session_key)
    try:
        while True:
            frame = await queue.get()
            await websocket.send_json(frame)
    except WebSocketDisconnect:
        logger.debug("WebSocket client disconnected from session %s", session_key)
    finally:
        await live_hub.unsubscribe(session_key, queue)
