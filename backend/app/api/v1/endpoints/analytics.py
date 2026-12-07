"""Flagship Analytics v1 endpoints (Pace/Deg, Telemetry Dominance, H2H, Season Explorer)."""

from typing import Optional
from fastapi import APIRouter, Path, Query

from app.services.analytics_service import analytics_service
from app.services.race_service import race_service

router = APIRouter(prefix="/analytics", tags=["analytics"])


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
    return await analytics_service.get_head_to_head(season, d1, d2)


@router.get("/season-explorer/{season}")
async def get_season_explorer(
    season: str = Path(...),
    era: str = Query("all"),
):
    year = race_service.validate_season(season)
    return await analytics_service.get_season_explorer(year, era=era)
