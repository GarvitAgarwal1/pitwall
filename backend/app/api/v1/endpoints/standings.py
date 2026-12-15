"""Standings v1 endpoints supporting 1950–2027 (with pre-1958 WCC handling & 2027 grid)."""

import asyncio

from fastapi import APIRouter, Path

from app.repositories.standings_repo import standings_repo
from app.schemas.standings import (
    ConstructorStandingItem,
    ConstructorStandingsResponse,
    DriverStandingItem,
    DriverStandingsResponse,
)
from app.services.race_service import race_service

router = APIRouter(prefix="/standings", tags=["standings"])


@router.get("/drivers/{season}", response_model=DriverStandingsResponse)
async def get_driver_standings(
    season: str = Path(..., description="Season year (1950–2027) or 'current'"),
) -> DriverStandingsResponse:
    race_service.validate_season(season)
    round_num, items, notice = await standings_repo.get_driver_standings(season)
    return DriverStandingsResponse(
        season=season,
        round=round_num,
        notice=notice,
        standings=[DriverStandingItem(**i) for i in items],
    )


@router.get("/constructors/{season}", response_model=ConstructorStandingsResponse)
async def get_constructor_standings(
    season: str = Path(..., description="Season year (1950–2027) or 'current'"),
) -> ConstructorStandingsResponse:
    race_service.validate_season(season)
    round_num, items, notice = await standings_repo.get_constructor_standings(season)
    return ConstructorStandingsResponse(
        season=season,
        round=round_num,
        notice=notice,
        standings=[ConstructorStandingItem(**i) for i in items],
    )


@router.get("/era-check/{season}")
async def get_standings_era_metadata(season: str = Path(...)):
    """Return era metadata & notices (e.g., pre-1958 no WCC, 2027 pre-season grid)."""
    year = race_service.validate_season(season)
    (rnd_d, _, note_d), (rnd_c, _, note_c) = await asyncio.gather(
        standings_repo.get_driver_standings(season),
        standings_repo.get_constructor_standings(season),
    )
    return {
        "season": year,
        "wcc_available": year >= 1958,
        "telemetry_available": 2023 <= year <= 2026,
        "round": rnd_d or rnd_c,
        "driver_notice": note_d,
        "constructor_notice": note_c,
    }
