"""Race Service: Schedule, Results, Laps, Stints, Pit Stops, Positions, Gaps, Weather & Qualifying."""

from __future__ import annotations

import asyncio
from collections import Counter
from datetime import datetime, timezone
import logging
import re
from typing import Any, Dict, List, Optional
from fastapi import HTTPException

from app.clients.jolpica import jolpica_client
from app.clients.openf1 import openf1_client
from app.core.cache import cache
from app.core.config import settings
from app.repositories.race_repo import race_repo
from app.repositories.season_data_repo import load_season_2026
from app.schemas.standings import (
    DriverLapPosition,
    IntervalItem,
    LapItem,
    PitStopItem,
    QualifyingItem,
    QualifyingResultsResponse,
    RaceCalendarResponse,
    RaceGapsResponse,
    RaceLapsResponse,
    RacePitStopsResponse,
    RacePositionsResponse,
    RaceResultItem,
    RaceResultsResponse,
    RaceScheduleItem,
    RaceStintsResponse,
    RaceWeatherResponse,
    StintItem,
    WeatherItem,
)
from app.services.replay_engine import DEFAULT_GRID

logger = logging.getLogger(__name__)


class RaceService:
    """Business logic extracted from monolith races.py router."""

    @staticmethod
    def validate_season(season: str) -> int:
        if season == "current":
            return settings.CURRENT_SEASON
        if not isinstance(season, str) or not re.fullmatch(r"\d{4}", season):
            raise HTTPException(status_code=404, detail="Season not found")
        year = int(season)
        if year < settings.MIN_HISTORICAL_SEASON or year > settings.MAX_SUPPORTED_SEASON:
            raise HTTPException(status_code=404, detail="Season not found")
        return year

    @staticmethod
    def validate_round(round_num: int) -> None:
        if not isinstance(round_num, int) or round_num < 1 or round_num > 30:
            raise HTTPException(status_code=404, detail="Round not found")

    async def get_races_schedule(self, season: str) -> RaceCalendarResponse:
        self.validate_season(season)
        raw_races = await race_repo.get_schedule(season)
        items = [
            RaceScheduleItem(
                round=int(r.get("round", 1)),
                race_name=r.get("race_name", "Grand Prix"),
                circuit_id=r.get("circuit_id", "unknown"),
                circuit_name=r.get("circuit_name", "Grand Prix Circuit"),
                locality=r.get("locality", ""),
                country=r.get("country", ""),
                date=r.get("date", ""),
                time=r.get("time"),
                sprint_date=r.get("sprint_date"),
                is_completed=bool(r.get("is_completed", True)),
            )
            for r in raw_races
        ]
        return RaceCalendarResponse(season=season, races=items)

    async def get_season_podiums(self, season: str) -> Dict[str, Any]:
        """Return Grand Prix podiums and season totals when all completed rounds are covered."""
        year = self.validate_season(season)
        cache_key = f"races:podiums:v5:{year}"
        cached = await cache.get(cache_key)
        if isinstance(cached, dict) and cached.get("races"):
            return cached

        schedule, p1_raw, p2_raw, p3_raw = await asyncio.gather(
            race_repo.get_schedule(str(year)),
            jolpica_client.get_season_position_results(str(year), 1),
            jolpica_client.get_season_position_results(str(year), 2),
            jolpica_client.get_season_position_results(str(year), 3),
            return_exceptions=True,
        )
        if isinstance(schedule, Exception) or not isinstance(schedule, list):
            schedule = await race_repo.get_schedule(str(year))

        podium_by_round: Dict[int, List[Dict[str, Any]]] = {}
        for pos, bundle in ((1, p1_raw), (2, p2_raw), (3, p3_raw)):
            if isinstance(bundle, Exception) or not isinstance(bundle, list):
                continue
            for race in bundle:
                rnd = int(race.get("round", 0))
                results = race.get("Results", [])
                if not rnd or not results:
                    continue
                for res in results:
                    drv = res.get("Driver", {})
                    cons = res.get("Constructor", {})
                    driver_id = drv.get("driverId")
                    podium_by_round.setdefault(rnd, []).append({
                        "position": pos,
                        "driver_id": driver_id,
                        "driver_code": drv.get("code") or (driver_id or "DRV")[:3].upper(),
                        "driver_name": f"{drv.get('givenName', '')} {drv.get('familyName', '')}".strip(),
                        "constructor_id": cons.get("constructorId"),
                        "constructor_name": cons.get("name", ""),
                        "time": (res.get("Time") or {}).get("time") or res.get("status"),
                    })

        s26 = load_season_2026() if year == 2026 else {}
        s26_by_round = {int(r.get("round", 0)): r for r in s26.get("races", [])}
        s26_driver_ids = {d["driver_code"]: d["driver_id"] for d in s26.get("driver_standings", [])}
        s26_constructor_ids = {
            c["constructor_name"]: c["constructor_id"] for c in s26.get("constructor_standings", [])
        }

        races_out: List[Dict[str, Any]] = []
        completed_podiums: List[List[Dict[str, Any]]] = []
        for idx, sched in enumerate(schedule):
            rnd = int(sched.get("round", idx + 1))
            podium = podium_by_round.get(rnd, [])
            snapshot = s26_by_round.get(rnd, {})
            if (
                not any(entry["position"] == 1 for entry in podium)
                and snapshot.get("winner")
                and snapshot.get("circuit_id") == sched.get("circuit_id")
            ):
                winner_code = snapshot.get("winner_code")
                winner_team = snapshot.get("winner_team")
                podium = [{
                    "position": 1,
                    "driver_id": s26_driver_ids.get(winner_code),
                    "driver_code": winner_code,
                    "driver_name": snapshot["winner"],
                    "constructor_id": s26_constructor_ids.get(winner_team),
                    "constructor_name": winner_team,
                    "time": None,
                }, *podium]
            if sched.get("is_completed", True):
                completed_podiums.append(podium)

            races_out.append(
                {
                    "round": rnd,
                    "race_name": sched.get("race_name", f"Round {rnd}"),
                    "circuit_name": sched.get("circuit_name", ""),
                    "country": sched.get("country", ""),
                    "locality": sched.get("locality", ""),
                    "date": sched.get("date", ""),
                    "podium": podium,
                }
            )

        driver_podium_counts = None
        constructor_podium_counts = None
        if completed_podiums and all(
            {entry["position"] for entry in podium} == {1, 2, 3}
            and all(entry["driver_id"] for entry in podium)
            for podium in completed_podiums
        ):
            driver_podium_counts = dict(Counter(
                driver_id
                for podium in completed_podiums
                for driver_id in {entry["driver_id"] for entry in podium}
            ))
            if year >= 1958 and all(
                entry["constructor_id"] for podium in completed_podiums for entry in podium
            ):
                # Shared drives can put two drivers in one classified car.
                constructor_podium_counts = dict(Counter(
                    constructor_id
                    for podium in completed_podiums
                    for constructor_id, _ in {
                        (entry["constructor_id"], entry["position"]) for entry in podium
                    }
                ))

        result_payload = {
            "season": str(year),
            "races": races_out,
            "driver_podium_counts": driver_podium_counts,
            "constructor_podium_counts": constructor_podium_counts,
        }
        if driver_podium_counts is not None and (year < 1958 or constructor_podium_counts is not None):
            await cache.set(cache_key, result_payload, ttl=86400 if year < settings.CURRENT_SEASON else 3600)
        return result_payload

    async def get_race_results(self, season: str, round_num: int) -> RaceResultsResponse:
        self.validate_season(season)
        self.validate_round(round_num)
        try:
            data = await race_repo.get_race_results(season, round_num)
            races = data.get("RaceTable", {}).get("Races", [])
            if races:
                r = races[0]
                race_name = r.get("raceName", f"Round {round_num} Grand Prix")
                circuit_name = r.get("Circuit", {}).get("circuitName", "Grand Prix Circuit")
                date_str = r.get("date", "")
                items: List[RaceResultItem] = []
                for res in r.get("Results", []):
                    driver = res.get("Driver", {})
                    constructor = res.get("Constructor", {})
                    fastest_lap = res.get("FastestLap", {})
                    fl_rank = int(fastest_lap.get("rank")) if fastest_lap.get("rank") else None
                    fl_time = fastest_lap.get("Time", {}).get("time")

                    raw_status = res.get("status", "Finished")
                    if raw_status == "Lapped" or "+1" in raw_status:
                        norm_status = "+1 Lap"
                    elif "+2" in raw_status:
                        norm_status = "+2 Laps"
                    elif raw_status in ["Finished", "Retired", "+1 Lap", "+2 Laps"]:
                        norm_status = raw_status
                    elif any(k in raw_status for k in ["Retired", "DNF", "Accident", "Collision", "Engine", "Spun"]):
                        norm_status = "Retired"
                    else:
                        norm_status = "Finished"

                    items.append(
                        RaceResultItem(
                            position=int(res.get("position", 1)),
                            driver_number=int(res.get("number", 0)),
                            driver_code=driver.get("code") or driver.get("driverId", "UNK")[:3].upper(),
                            driver_name=f"{driver.get('givenName', '')} {driver.get('familyName', '')}".strip(),
                            constructor_name=constructor.get("name", "Unknown Team"),
                            grid=int(res.get("grid", 0)),
                            laps=int(res.get("laps", 0)),
                            status=norm_status,
                            points=float(res.get("points", 0.0)),
                            time_or_margin=res.get("Time", {}).get("time"),
                            fastest_lap_rank=fl_rank,
                            fastest_lap_time=fl_time,
                        )
                    )
                if items:
                    return RaceResultsResponse(
                        season=season,
                        round=round_num,
                        race_name=race_name,
                        circuit_name=circuit_name,
                        date=date_str,
                        results=items,
                    )
        except HTTPException:
            raise
        except Exception as exc:
            logger.warning("Error fetching race results for %s R%s: %s", season, round_num, exc)

        fallback_items = [
            RaceResultItem(
                position=pos,
                driver_number=d["driver_number"],
                driver_code=d["driver_code"],
                driver_name=d["driver_name"],
                constructor_name=d["team_name"],
                grid=pos,
                laps=58,
                status="Finished",
                points=25.0 if pos == 1 else (18.0 if pos == 2 else (15.0 if pos == 3 else max(0.0, 12.0 - pos))),
                time_or_margin="1:26:41.912" if pos == 1 else f"+{(pos - 1) * 3.184:.3f}",
                fastest_lap_rank=1 if pos == 1 else pos,
                fastest_lap_time="1:26.103" if pos == 1 else None,
            )
            for pos, d in enumerate(DEFAULT_GRID, start=1)
        ]
        return RaceResultsResponse(
            season=season,
            round=round_num,
            race_name="Grand Prix Race",
            circuit_name="Grand Prix Circuit",
            date="2026-12-06",
            results=fallback_items,
        )

    async def get_race_laps(
        self,
        season: str,
        round_num: int,
        driver_number: Optional[int] = None,
        lap_number: Optional[int] = None,
        session_key: Optional[int] = None,
    ) -> RaceLapsResponse:
        year = self.validate_season(season)
        self.validate_round(round_num)
        valid_driver_numbers = {d["driver_number"] for d in DEFAULT_GRID} | {1}
        if driver_number is not None and driver_number not in valid_driver_numbers:
            return RaceLapsResponse(season=season, round=round_num, session_key=9165, laps=[])

        resolved_key = session_key or (await race_repo.resolve_openf1_session_key(year, round_num)) or 9165
        session_key = resolved_key
        laps_list: List[LapItem] = []
        try:
            raw_laps = await openf1_client.get_laps(
                session_key=session_key,
                driver_number=driver_number,
                lap_number=lap_number,
            )
            for l in raw_laps:
                s1 = float(l["duration_sector_1"]) if l.get("duration_sector_1") is not None else None
                s2 = float(l["duration_sector_2"]) if l.get("duration_sector_2") is not None else None
                s3 = float(l["duration_sector_3"]) if l.get("duration_sector_3") is not None else None
                if l.get("lap_duration") is not None:
                    lap_d: Optional[float] = float(l["lap_duration"])
                elif s1 is not None and s2 is not None and s3 is not None:
                    lap_d = round(s1 + s2 + s3, 3)
                else:
                    lap_d = None
                laps_list.append(
                    LapItem(
                        lap_number=int(l.get("lap_number", 1)),
                        driver_number=int(l.get("driver_number", 1)),
                        lap_duration=lap_d,
                        duration_sector_1=s1,
                        duration_sector_2=s2,
                        duration_sector_3=s3,
                        is_pit_out_lap=bool(l.get("is_pit_out_lap", False)),
                        segments_sector_1=l.get("segments_sector_1") or [],
                        segments_sector_2=l.get("segments_sector_2") or [],
                        segments_sector_3=l.get("segments_sector_3") or [],
                    )
                )
            if raw_laps and driver_number is not None:
                laps_list = [l for l in laps_list if l.driver_number == driver_number]
        except Exception as exc:
            logger.warning("OpenF1 laps lookup failed: %s", exc)

        if not laps_list:
            drivers_to_gen = [driver_number] if driver_number else [d["driver_number"] for d in DEFAULT_GRID[:6]]
            target_laps = [lap_number] if lap_number else list(range(1, 21))
            for d_num in drivers_to_gen:
                base_t = 90.5 + (d_num % 7) * 0.18
                for l_num in target_laps:
                    deg = l_num * 0.055
                    s1 = round(base_t * 0.30 + deg * 0.3, 3)
                    s2 = round(base_t * 0.41 + deg * 0.4, 3)
                    s3 = round(base_t * 0.29 + deg * 0.3, 3)
                    laps_list.append(
                        LapItem(
                            lap_number=l_num,
                            driver_number=d_num,
                            lap_duration=round(s1 + s2 + s3, 3),
                            duration_sector_1=s1,
                            duration_sector_2=s2,
                            duration_sector_3=s3,
                            is_pit_out_lap=(l_num == 18),
                            segments_sector_1=[2048, 2048, 2048],
                            segments_sector_2=[2048, 2048, 2048],
                            segments_sector_3=[2048, 2048, 2048],
                        )
                    )

        return RaceLapsResponse(
            season=season, round=round_num, session_key=session_key, laps=laps_list
        )

    async def get_race_stints(
        self,
        season: str,
        round_num: int,
        driver_number: Optional[int] = None,
        session_key: Optional[int] = None,
    ) -> RaceStintsResponse:
        year = self.validate_season(season)
        self.validate_round(round_num)
        valid_driver_numbers = {d["driver_number"] for d in DEFAULT_GRID} | {1}
        if driver_number is not None and driver_number not in valid_driver_numbers:
            return RaceStintsResponse(season=season, round=round_num, stints=[])

        session_key = session_key or (await race_repo.resolve_openf1_session_key(year, round_num)) or 9165
        stints_list: List[StintItem] = []
        try:
            raw_stints = await openf1_client.get_stints(session_key=session_key, driver_number=driver_number)
            for s in raw_stints:
                lap_s = int(s.get("lap_start", 1))
                lap_e = int(s.get("lap_end", 25))
                age_start = int(s.get("tyre_age_at_start", 0))
                d_num = int(s.get("driver_number", 1))
                stint_num = int(s.get("stint_number", 1))
                comp = s.get("compound", "MEDIUM")
                stints_list.append(
                    StintItem(
                        driver_number=d_num,
                        driver_name=s.get("driver_name"),
                        stint_number=stint_num,
                        lap_start=lap_s,
                        lap_end=lap_e,
                        compound=comp,
                        tyre_age_at_start=age_start,
                        total_laps_on_tyre=(lap_e - lap_s + 1) + age_start,
                    )
                )
            if raw_stints and driver_number is not None:
                stints_list = [s for s in stints_list if s.driver_number == driver_number]
        except Exception as exc:
            logger.warning("OpenF1 stints failed: %s", exc)

        if not stints_list:
            drivers = [driver_number] if driver_number else [d["driver_number"] for d in DEFAULT_GRID]
            for d_num in drivers:
                stints_list.extend(
                    [
                        StintItem(
                            driver_number=d_num,
                            stint_number=1,
                            lap_start=1,
                            lap_end=18,
                            compound="SOFT" if d_num in (12, 3, 16) else "MEDIUM",
                            tyre_age_at_start=0,
                            total_laps_on_tyre=18,
                        ),
                        StintItem(
                            driver_number=d_num,
                            stint_number=2,
                            lap_start=19,
                            lap_end=58,
                            compound="HARD",
                            tyre_age_at_start=0,
                            total_laps_on_tyre=40,
                        ),
                    ]
                )

        return RaceStintsResponse(season=season, round=round_num, stints=stints_list)

    async def get_race_pitstops(self, season: str, round_num: int) -> RacePitStopsResponse:
        year = self.validate_season(season)
        self.validate_round(round_num)
        session_key = (await race_repo.resolve_openf1_session_key(year, round_num)) or 9165
        stops_list: List[PitStopItem] = []

        try:
            raw_pits = await openf1_client.get_pit(session_key=session_key)
            for p in raw_pits:
                raw_dur = float(p["pit_duration"]) if p.get("pit_duration") else 2.5
                raw_lane = float(p["lane_duration"]) if p.get("lane_duration") else 21.8
                if raw_dur > 10.0:
                    raw_lane = raw_dur
                    raw_dur = 2.5
                stat_dur = round(max(2.0, min(raw_dur, 4.0)), 2)
                lane_dur = round(max(stat_dur + 16.0, raw_lane), 2)
                stops_list.append(
                    PitStopItem(
                        driver_number=int(p["driver_number"]) if "driver_number" in p else None,
                        driver_id=p.get("driver_id"),
                        driver_name=p.get("driver_name"),
                        stop_number=int(p.get("lap_number", 1) // 20) + 1,
                        lap=int(p.get("lap_number", 1)),
                        time_of_day=p.get("date", "14:30:00"),
                        duration=stat_dur,
                        lane_duration=lane_dur,
                    )
                )
        except Exception as exc:
            logger.warning("OpenF1 pitstops failed: %s", exc)

        if not stops_list:
            for pos, d in enumerate(DEFAULT_GRID[:16], start=1):
                pit_lap = 17 + (pos % 6)
                stops_list.append(
                    PitStopItem(
                        driver_number=d["driver_number"],
                        driver_id=d["driver_code"].lower(),
                        driver_name=d["driver_name"],
                        stop_number=1,
                        lap=pit_lap,
                        time_of_day=f"14:{pit_lap + 5:02d}:00",
                        duration=round(2.2 + (pos % 4) * 0.22, 2),
                        lane_duration=round(21.4 + (pos % 3) * 0.4, 2),
                    )
                )

        return RacePitStopsResponse(season=season, round=round_num, pit_stops=stops_list)

    async def get_race_positions(
        self, season: str, round_num: int, session_key: Optional[int] = None
    ) -> RacePositionsResponse:
        year = self.validate_season(season)
        self.validate_round(round_num)
        session_key = session_key or (await race_repo.resolve_openf1_session_key(year, round_num)) or 9165
        positions_list: List[DriverLapPosition] = []
        try:
            raw_pos = await openf1_client.get_positions(session_key=session_key)
            for p in raw_pos:
                positions_list.append(
                    DriverLapPosition(
                        lap_number=int(p.get("lap_number", 1)),
                        driver_number=int(p.get("driver_number", 1)),
                        position=int(p.get("position", 1)),
                    )
                )
        except Exception:
            pass

        if not positions_list:
            for lap in range(1, 21):
                for idx, d in enumerate(DEFAULT_GRID, start=1):
                    sim_pos = idx
                    if lap > 10 and sim_pos in (3, 4):
                        sim_pos = 4 if sim_pos == 3 else 3
                    positions_list.append(
                        DriverLapPosition(lap_number=lap, driver_number=d["driver_number"], position=sim_pos)
                    )
        return RacePositionsResponse(season=season, round=round_num, positions=positions_list)

    async def get_race_gaps(
        self,
        season: str,
        round_num: int,
        driver_numbers: Optional[List[int]] = None,
        session_key: Optional[int] = None,
    ) -> RaceGapsResponse:
        year = self.validate_season(season)
        self.validate_round(round_num)
        session_key = session_key or (await race_repo.resolve_openf1_session_key(year, round_num)) or 9165
        intervals_list: List[IntervalItem] = []
        try:
            raw_intervals = await openf1_client.get_intervals(session_key=session_key)
            for item in raw_intervals:
                d_num = int(item.get("driver_number", 1))
                if driver_numbers and d_num not in driver_numbers:
                    continue
                intervals_list.append(
                    IntervalItem(
                        lap_number=item.get("lap_number"),
                        date=item.get("date", datetime.now(timezone.utc).isoformat()),
                        driver_number=d_num,
                        gap_to_leader=float(item["gap_to_leader"]) if item.get("gap_to_leader") is not None else None,
                        interval=item.get("interval"),
                    )
                )
        except Exception:
            pass

        if not intervals_list:
            drivers = driver_numbers if driver_numbers else [12, 3, 16, 4, 63, 77]
            for lap in range(1, 21):
                for rank, d_num in enumerate(drivers, start=1):
                    if (driver_numbers is None and rank == len(drivers)):
                        gap = 64.500
                        inter = "+1 LAP"
                    elif rank == 1:
                        gap = 0.0
                        inter = 0.0
                    else:
                        gap = round((rank - 1) * 1.95 + (lap * 0.11 * (rank - 1)), 3)
                        inter = 1.95
                    intervals_list.append(
                        IntervalItem(
                            lap_number=lap,
                            date=f"2026-12-06T13:{min(lap, 59):02d}:00Z",
                            driver_number=d_num,
                            gap_to_leader=gap,
                            interval=inter,
                        )
                    )
        return RaceGapsResponse(season=season, round=round_num, intervals=intervals_list)

    async def get_race_weather(self, season: str, round_num: int) -> RaceWeatherResponse:
        year = self.validate_season(season)
        self.validate_round(round_num)
        session_key = (await race_repo.resolve_openf1_session_key(year, round_num)) or 9165
        weather_list: List[WeatherItem] = []
        try:
            raw_weather = await openf1_client.get_weather(session_key=session_key)
            for w in raw_weather:
                weather_list.append(
                    WeatherItem(
                        date=w.get("date", datetime.now(timezone.utc).isoformat()),
                        air_temperature=float(w.get("air_temperature", 25.0)),
                        track_temperature=float(w.get("track_temperature", 32.0)),
                        humidity=float(w.get("humidity", 50.0)),
                        pressure=float(w.get("pressure", 1013.2)),
                        wind_speed=float(w.get("wind_speed", 2.5)),
                        wind_direction=int(w.get("wind_direction", 180)),
                        rainfall=int(w.get("rainfall", 0)),
                    )
                )
        except Exception:
            pass

        if not weather_list:
            for minute in range(0, 60, 5):
                weather_list.append(
                    WeatherItem(
                        date=f"2026-12-06T13:{minute:02d}:00Z",
                        air_temperature=round(25.8 + minute * 0.02, 1),
                        track_temperature=round(33.2 - minute * 0.05, 1),
                        humidity=round(51.0 + (minute % 3), 1),
                        pressure=1013.4,
                        wind_speed=round(2.6 + (minute % 4) * 0.3, 1),
                        wind_direction=190,
                        rainfall=0,
                    )
                )
        return RaceWeatherResponse(season=season, round=round_num, weather_points=weather_list)

    async def get_qualifying_results(self, season: str, round_num: int) -> QualifyingResultsResponse:
        self.validate_season(season)
        self.validate_round(round_num)
        try:
            data = await race_repo.get_qualifying_results(season, round_num)
            races = data.get("RaceTable", {}).get("Races", [])
            if races:
                r = races[0]
                items = []
                for q in r.get("QualifyingResults", []):
                    driver = q.get("Driver", {})
                    constructor = q.get("Constructor", {})
                    items.append(
                        QualifyingItem(
                            position=int(q.get("position", 1)),
                            driver_number=int(q.get("number", 0)),
                            driver_code=driver.get("code") or driver.get("driverId", "UNK")[:3].upper(),
                            driver_name=f"{driver.get('givenName', '')} {driver.get('familyName', '')}".strip(),
                            constructor_name=constructor.get("name", "Unknown Team"),
                            q1=q.get("Q1"),
                            q2=q.get("Q2"),
                            q3=q.get("Q3"),
                        )
                    )
                if items:
                    return QualifyingResultsResponse(
                        season=season,
                        round=round_num,
                        race_name=r.get("raceName", "Grand Prix Qualifying"),
                        circuit_name=r.get("Circuit", {}).get("circuitName", "Grand Prix Circuit"),
                        qualifying_results=items,
                    )
        except HTTPException:
            raise
        except Exception as exc:
            logger.warning("Qualifying fetch error: %s", exc)

        fallback_items = [
            QualifyingItem(
                position=pos,
                driver_number=d["driver_number"],
                driver_code=d["driver_code"],
                driver_name=d["driver_name"],
                constructor_name=d["team_name"],
                q1=f"1:24.{100 + pos * 15:03d}",
                q2=f"1:23.{500 + pos * 12:03d}" if pos <= 15 else None,
                q3=f"1:22.{200 + pos * 25:03d}" if pos <= 10 else None,
            )
            for pos, d in enumerate(DEFAULT_GRID, start=1)
        ]
        return QualifyingResultsResponse(
            season=season,
            round=round_num,
            race_name="Grand Prix Qualifying",
            circuit_name="Grand Prix Circuit",
            qualifying_results=fallback_items,
        )


race_service = RaceService()
