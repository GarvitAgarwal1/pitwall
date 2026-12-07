"""Calendar endpoints for 2027 Pre-Season, 1950–2027 schedules, and .ics export."""

from fastapi import APIRouter, Path
from fastapi.responses import Response

from app.core.config import settings
from app.services.calendar_service import calendar_service
from app.services.race_service import race_service

router = APIRouter(prefix="/calendar", tags=["calendar"])


@router.get("/meta")
async def get_calendar_meta():
    """Return active season metadata (off-season readiness, current/upcoming seasons)."""
    return {
        "current_season": settings.CURRENT_SEASON,
        "upcoming_season": settings.UPCOMING_SEASON,
        "off_season_mode": settings.OFF_SEASON_MODE,
        "testing_start_utc": "2027-02-24T07:00:00Z",
        "round1_start_utc": "2027-03-14T15:00:00Z",
        "round1_name": "2027 Bahrain Grand Prix",
    }


@router.get("/2027/ics")
async def download_2027_ics():
    """Download RFC-5545 .ics calendar file for 2027 Pre-Season Testing + 24 rounds."""
    ics_payload = calendar_service.generate_2027_ics()
    return Response(
        content=ics_payload,
        media_type="text/calendar",
        headers={"Content-Disposition": 'attachment; filename="pitwall-2027-f1-calendar.ics"'},
    )


@router.get("/{season}")
async def get_season_calendar(
    season: str = Path(..., description="Season year (1950–2027) or 'current'"),
):
    """Fetch complete Grand Prix schedule (with 2027 Testing & Sprint badges)."""
    race_service.validate_season(season)
    return await calendar_service.get_calendar(season)
