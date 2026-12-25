"""Standings v1 endpoints supporting 1950–2027 (with pre-1958 WCC handling & 2027 grid)."""

import asyncio
from functools import lru_cache
from zipfile import ZipFile

from app.core.config import SEED_DATA_DIR

from fastapi import APIRouter, Path, Response

from app.repositories.standings_repo import standings_repo
from app.schemas.standings import (
    ConstructorStandingItem,
    ConstructorStandingsResponse,
    DriverStandingItem,
    DriverStandingsResponse,
)
from app.services.race_service import race_service

router = APIRouter(prefix="/standings", tags=["standings"])


@lru_cache(maxsize=12)
def _season_board(season: int) -> bytes:
    with ZipFile(SEED_DATA_DIR / "season-boards.zip") as archive:
        return archive.read(f"{season}.json")


@router.get("/archive/{season}")
def get_archive_board(season: int = Path(..., ge=1950, le=2026)) -> Response:
    """Completed F1DB standings and Grand Prix podiums in one local read.

    Archive identifiers are scoped to F1DB. NR denotes a participant without
    a published championship rank. A classified tie keeps its shared position.
    """
    return Response(_season_board(season), media_type="application/json",
                    headers={"Cache-Control": "public, max-age=3600"})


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
