"""Flagship Analytics v1 endpoints (Pace/Deg, Telemetry Dominance, H2H, Season Explorer)."""

from typing import Optional
from fastapi import APIRouter, HTTPException, Path, Query

from app.services.analytics_service import analytics_service
from app.services.driver_comparison import InvalidDriverComparison
from app.services.race_service import race_service
from app.services.session_analysis import get_season_sessions, get_session_analysis
from app.services import session_history

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/sessions/{season}")
async def list_analysis_sessions(season: str, archive: bool = False):
    year = race_service.validate_season(season)
    if year < 2023 or (archive and year <= 2026):
        return session_history.catalog(year)
    return await get_season_sessions(year)


@router.get("/archive/{year}/{rnd}/{code}")
async def read_archived_session(year: int = Path(ge=1950, le=2026), rnd: int = Path(ge=1, le=30),
                                code: str = Path(pattern="^(fp[1-4]|q|sq|s|r)$"), timing: bool = False):
    data = session_history.classification(year, rnd, code)
    if data is None:
        raise HTTPException(status_code=404, detail="No recorded session for this round")
    if timing:
        if not data["timing"]:
            raise HTTPException(status_code=404, detail="Individual laps were not recorded for this session")
        data = await session_history.timing(year, rnd, code)
        if not data:
            raise HTTPException(status_code=503, detail="Recorded timing unavailable. Results remain available.")
    return data


@router.get("/session/{session_key}")
async def read_session_analysis(session_key: int = Path(gt=0)):
    return await get_session_analysis(session_key)


@router.get("/pace/{season}/{round}")
async def get_race_pace_analysis(
    season: str = Path(...),
    round_num: int = Path(..., alias="round"),
    clean_air_only: bool = Query(True, description="Filter out pit-out/in & SC/VSC outlier laps"),
):
    year = race_service.validate_season(season)
    race_service.validate_round(round_num)
    return await analytics_service.get_race_pace_and_degradation(year, round_num, clean_air_only)


@router.get("/telemetry-compare")
async def get_telemetry_dominance(
    season: int = Query(2026),
    round_num: int = Query(23, alias="round"),
    d1: int = Query(12, description="First driver racing number"),
    d2: int = Query(3, description="Second driver racing number"),
    lap: Optional[int] = Query(None),
):
    race_service.validate_season(str(season))
    race_service.validate_round(round_num)
    return await analytics_service.get_telemetry_dominance(season, round_num, d1, d2, lap)


@router.get("/h2h")
async def get_head_to_head(
    season: int = Query(2026),
    d1: str = Query("antonelli", description="Driver 1 ID or code"),
    d2: str = Query("russell", description="Driver 2 ID or code"),
):
    race_service.validate_season(str(season))
    try:
        return await analytics_service.get_head_to_head(season, d1.strip(), d2.strip())
    except InvalidDriverComparison as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@router.get("/teammate-h2h")
async def get_teammate_h2h_grid(season: int = Query(2026)):
    race_service.validate_season(str(season))
    return await analytics_service.get_teammate_h2h_grid(season)


@router.get("/season-explorer/{season}")
async def get_season_explorer(
    season: str = Path(...),
    era: str = Query("all"),
):
    year = race_service.validate_season(season)
    return await analytics_service.get_season_explorer(year, era=era)
