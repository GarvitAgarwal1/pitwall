"""Session Replay Studio v1 endpoints powered by replay_engine."""

from typing import Optional
from fastapi import APIRouter, Path, Query

from app.services.replay_engine import replay_engine

router = APIRouter(prefix="/replay", tags=["replay"])


@router.get("/sessions")
async def list_replay_sessions(
    season: Optional[int] = Query(None, description="Optional filter (2023–2026)"),
):
    """Return curated & OpenF1 sessions available for full telemetry replay."""
    sessions = await replay_engine.get_available_sessions(season=season)
    return {"count": len(sessions), "sessions": sessions}


@router.get("/{session_key}/frame")
async def get_replay_frame(
    session_key: int = Path(...),
    lap: int = Query(1, ge=1, le=80),
    phase: float = Query(0.0, ge=0.0, le=1.0),
):
    """Return synchronized TimingTower + TrackMap + Race Control + Team Radio frame."""
    return await replay_engine.get_replay_frame(session_key=session_key, lap=lap, phase=phase)
