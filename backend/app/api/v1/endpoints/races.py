"""Thin Races & Weekend Sessions v1 router delegating all logic to race_service."""

from typing import List, Optional
from fastapi import APIRouter, Path, Query

from app.schemas.standings import (
    QualifyingResultsResponse,
    RaceCalendarResponse,
    RaceGapsResponse,
    RaceLapsResponse,
    RacePitStopsResponse,
    RacePositionsResponse,
    RaceResultsResponse,
    RaceStintsResponse,
    RaceWeatherResponse,
)
from app.services.race_service import race_service

router = APIRouter(tags=["races"])


@router.get("/races/{season}", response_model=RaceCalendarResponse)
async def get_races_schedule(season: str = Path(...)) -> RaceCalendarResponse:
    return await race_service.get_races_schedule(season)


@router.get("/races/{season}/podiums")
async def get_season_podiums(season: str = Path(...)):
    return await race_service.get_season_podiums(season)


@router.get("/races/{season}/{round}/results", response_model=RaceResultsResponse)
async def get_race_results(
    season: str = Path(...), round_num: int = Path(..., alias="round")
) -> RaceResultsResponse:
    return await race_service.get_race_results(season, round_num)


@router.get("/races/{season}/{round}/laps", response_model=RaceLapsResponse)
async def get_race_laps(
    season: str = Path(...),
    round_num: int = Path(..., alias="round"),
    driver_number: Optional[int] = Query(None),
    lap_number: Optional[int] = Query(None),
) -> RaceLapsResponse:
    return await race_service.get_race_laps(season, round_num, driver_number, lap_number)


@router.get("/races/{season}/{round}/stints", response_model=RaceStintsResponse)
async def get_race_stints(
    season: str = Path(...),
    round_num: int = Path(..., alias="round"),
    driver_number: Optional[int] = Query(None),
) -> RaceStintsResponse:
    return await race_service.get_race_stints(season, round_num, driver_number)


@router.get("/races/{season}/{round}/pitstops", response_model=RacePitStopsResponse)
async def get_race_pitstops(
    season: str = Path(...), round_num: int = Path(..., alias="round")
) -> RacePitStopsResponse:
    return await race_service.get_race_pitstops(season, round_num)


@router.get("/races/{season}/{round}/positions", response_model=RacePositionsResponse)
async def get_race_positions(
    season: str = Path(...), round_num: int = Path(..., alias="round")
) -> RacePositionsResponse:
    return await race_service.get_race_positions(season, round_num)


@router.get("/races/{season}/{round}/gaps", response_model=RaceGapsResponse)
async def get_race_gaps(
    season: str = Path(...),
    round_num: int = Path(..., alias="round"),
    driver_numbers: Optional[List[int]] = Query(None),
) -> RaceGapsResponse:
    return await race_service.get_race_gaps(season, round_num, driver_numbers)


@router.get("/races/{season}/{round}/weather", response_model=RaceWeatherResponse)
async def get_race_weather(
    season: str = Path(...), round_num: int = Path(..., alias="round")
) -> RaceWeatherResponse:
    return await race_service.get_race_weather(season, round_num)


@router.get("/qualifying/{season}/{round}", response_model=QualifyingResultsResponse)
async def get_qualifying_results(
    season: str = Path(...), round_num: int = Path(..., alias="round")
) -> QualifyingResultsResponse:
    return await race_service.get_qualifying_results(season, round_num)
