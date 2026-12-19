"""Calendar endpoints for 2027 Pre-Season, 1950–2027 schedules, and .ics export."""

from fastapi import APIRouter, Path
from fastapi.responses import Response

from app.core.config import settings
from app.repositories.season_data_repo import load_season_2027
from app.services.calendar_service import calendar_service
from app.services.race_service import race_service

router = APIRouter(prefix="/calendar", tags=["calendar"])


@router.get("/meta")
async def get_calendar_meta():
    """Return active season metadata (off-season readiness, current/upcoming seasons)."""
    seed = load_season_2027()
    testing = seed.get("pre_season_testing") or {}
    first_test = next(iter(testing.get("sessions", [])), {})
    opener = next((r for r in seed.get("races", []) if r.get("round") == 1), {})
    race = next((s for s in opener.get("sessions", []) if s.get("id") == "race"), {})
    return {
        "current_season": settings.CURRENT_SEASON,
        "upcoming_season": settings.UPCOMING_SEASON,
        "off_season_mode": settings.OFF_SEASON_MODE,
        "testing_start_date": testing.get("start_date"),
        "testing_end_date": testing.get("end_date"),
        "testing_start_utc": first_test.get("start_utc"),
        "round1_start_utc": race.get("start_utc"),
        "round1_name": f"2027 {opener['race_name']}" if opener else None,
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
