"""Flagship Multi-Era Analytics Service (1950–2026 Historical + 2023–2026 OpenF1 Telemetry)."""

from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
import logging
import math
import statistics
from typing import Any, Awaitable, Callable, Dict, List, Optional, Tuple

from app.clients.openf1 import openf1_client
from app.core.config import settings
from app.repositories.race_repo import race_repo
from app.repositories.season_data_repo import load_season_2026
from app.repositories.standings_repo import standings_repo
from app.services.race_service import race_service
from app.services.replay_engine import DEFAULT_GRID

logger = logging.getLogger(__name__)


def _parse_iso_ts(val: Optional[str]) -> Optional[float]:
    if not val:
        return None
    try:
        return datetime.fromisoformat(str(val).replace("Z", "+00:00")).timestamp()
    except ValueError:
        return None


def _resample_car_data(raw: List[Dict[str, Any]], samples: int = 120) -> List[Dict[str, float]]:
    """Resample chronological OpenF1 car_data frames onto [0..samples] normalized distance bins."""
    valid = [pt for pt in raw if _parse_iso_ts(pt.get("date")) is not None and pt.get("speed") is not None]
    if len(valid) < 5:
        return []
    timed = sorted(((float(_parse_iso_ts(pt["date"])), pt) for pt in valid), key=lambda x: x[0])
    t0 = timed[0][0]
    t1 = timed[-1][0]
    total_dt = max(1e-3, t1 - t0)

    # Integrate trapezoidal distance along the real lap
    cum_dist = [0.0]
    for idx in range(1, len(timed)):
        dt = max(0.0, timed[idx][0] - timed[idx - 1][0])
        v_avg = 0.5 * (float(timed[idx - 1][1]["speed"]) + float(timed[idx][1]["speed"])) / 3.6
        cum_dist.append(cum_dist[-1] + dt * v_avg)
    total_dist = max(100.0, cum_dist[-1])

    out: List[Dict[str, float]] = []
    ptr = 0
    for step_idx in range(samples + 1):
        target_d = (step_idx / samples) * total_dist
        while ptr + 1 < len(cum_dist) and cum_dist[ptr + 1] < target_d:
            ptr += 1
        d_lo = cum_dist[ptr]
        d_hi = cum_dist[min(ptr + 1, len(cum_dist) - 1)]
        w = (target_d - d_lo) / (d_hi - d_lo) if d_hi > d_lo else 0.0
        p_a = timed[ptr][1]
        p_b = timed[min(ptr + 1, len(timed) - 1)][1]
        t_interp = timed[ptr][0] + w * (timed[min(ptr + 1, len(timed) - 1)][0] - timed[ptr][0]) - t0
        spd = float(p_a["speed"]) + w * (float(p_b["speed"]) - float(p_a["speed"]))
        thr = float(p_a.get("throttle") or 0) + w * (float(p_b.get("throttle") or 0) - float(p_a.get("throttle") or 0))
        brk = float(p_a.get("brake") or 0) + w * (float(p_b.get("brake") or 0) - float(p_a.get("brake") or 0))
        gear = int(round(float(p_a.get("n_gear") or 4) + w * (float(p_b.get("n_gear") or 4) - float(p_a.get("n_gear") or 4))))
        rpm = int(round(float(p_a.get("rpm") or 9000) + w * (float(p_b.get("rpm") or 9000) - float(p_a.get("rpm") or 9000))))
        drs = 1 if int(p_a.get("drs") or 0) >= 10 or int(p_b.get("drs") or 0) >= 10 else 0
        out.append({
            "progress": step_idx / samples,
            "dist_m": round(target_d, 1),
            "elapsed_s": t_interp if total_dt > 0 else 0.0,
            "speed": round(spd, 1),
            "throttle": round(thr, 1),
            "brake": round(brk, 1),
            "gear": max(1, min(8, gear)),
            "rpm": rpm,
            "drs": drs,
        })
    return out


class SameDriverComparison(ValueError):
    """Both inputs identify the same competitor."""


class AnalyticsService:
    """Powers Analytics Suite tabs and 1v1 Driver Comparison with accurate multi-era data."""

    def __init__(self) -> None:
        self._inflight: Dict[tuple, asyncio.Future] = {}

    async def _coalesced(
        self,
        cache_key: str,
        ttl: int,
        builder: Callable[[], Awaitable[Any]],
        should_cache: Optional[Callable[[Any], bool]] = None,
    ) -> Any:
        # Coalesce simultaneous in-flight callers without bypassing lower repo/client caches
        loop = asyncio.get_running_loop()
        flight_key = (id(loop), cache_key)
        inflight = self._inflight.get(flight_key)
        if inflight is not None and not inflight.done():
            return await asyncio.shield(inflight)

        fut: asyncio.Future = loop.create_future()
        self._inflight[flight_key] = fut
        try:
            result = await builder()
            if not fut.done():
                fut.set_result(result)
            return result
        except BaseException as exc:
            if not fut.done():
                fut.set_exception(exc)
                fut.exception()
            raise
        finally:
            self._inflight.pop(flight_key, None)

    async def _get_session_driver_lookup(self, session_key: Optional[int]) -> Dict[int, Dict[str, Any]]:
        """Build accurate driver metadata dict for a specific OpenF1 session instead of 2027 defaults."""
        fallback = {d["driver_number"]: dict(d) for d in DEFAULT_GRID}
        if not session_key:
            return fallback
        try:
            drivers = await openf1_client.get_drivers(session_key=session_key)
            if drivers:
                out = {}
                for row in drivers:
                    num = int(row.get("driver_number") or 0)
                    if not num:
                        continue
                    out[num] = {
                        "driver_number": num,
                        "driver_code": row.get("name_acronym") or f"D{num}",
                        "driver_name": row.get("full_name") or f"Car #{num}",
                        "team_name": row.get("team_name") or "Team",
                        "team_colour": str(row.get("team_colour") or "94A3B8").lstrip("#"),
                    }
                return out
        except Exception as exc:
            logger.debug("OpenF1 session drivers lookup fallback: %s", exc)
        return fallback

    async def get_race_pace_and_degradation(
        self,
        season: int,
        round_num: int,
        clean_air_only: bool = True,
    ) -> Dict[str, Any]:
        """
        Tab A: Race Pace & Degradation (2023–2026 via OpenF1 laps + real stint tyre age).
        Gracefully returns era notice for pre-2023 seasons.
        """
        if season < settings.TELEMETRY_MIN_SEASON or season > settings.CURRENT_SEASON:
            return {
                "season": season,
                "round": round_num,
                "telemetry_available": False,
                "era_notice": f"High-frequency lap, stint, and tyre telemetry is available for {settings.TELEMETRY_MIN_SEASON}–{settings.CURRENT_SEASON} seasons.",
                "clean_air_only": clean_air_only,
                "drivers": [],
                "lap_distributions": [],
                "degradation_curves": [],
                "stints": [],
                "gap_evolution": [],
                "position_evolution": [],
            }

        cache_key = f"analytics:pace:v2:{season}:{round_num}:{int(clean_air_only)}"
        ttl = 86400 if season < settings.CURRENT_SEASON else 21600
        return await self._coalesced(
            cache_key,
            ttl,
            lambda: self._build_race_pace_and_degradation(season, round_num, clean_air_only),
            should_cache=lambda res: bool(res.get("lap_distributions")),
        )

    async def _build_race_pace_and_degradation(
        self,
        season: int,
        round_num: int,
        clean_air_only: bool,
    ) -> Dict[str, Any]:
        resolved_key = await race_repo.resolve_openf1_session_key(season, round_num)
        session_key = resolved_key or 9165
        laps_resp, stints_resp, driver_lookup, gaps_resp, pos_resp = await asyncio.gather(
            race_service.get_race_laps(str(season), round_num, session_key=session_key),
            race_service.get_race_stints(str(season), round_num, session_key=session_key),
            self._get_session_driver_lookup(resolved_key),
            race_service.get_race_gaps(str(season), round_num, session_key=session_key),
            race_service.get_race_positions(str(season), round_num, session_key=session_key),
        )

        stints_by_driver: Dict[int, List[Any]] = {}
        for s in stints_resp.stints:
            stints_by_driver.setdefault(s.driver_number, []).append(s)

        by_driver: Dict[int, List[float]] = {}
        lap_series: Dict[int, List[Dict[str, Any]]] = {}
        for l in laps_resp.laps:
            if l.lap_duration is None or l.lap_duration <= 0:
                continue
            if clean_air_only and (l.is_pit_out_lap or l.lap_number == 1):
                continue
            by_driver.setdefault(l.driver_number, []).append(l.lap_duration)
            lap_series.setdefault(l.driver_number, []).append(
                {"lap": l.lap_number, "time": l.lap_duration, "pit_out": l.is_pit_out_lap}
            )

        distributions: List[Dict[str, Any]] = []
        degradation_curves: List[Dict[str, Any]] = []
        lap_pace_series: List[Dict[str, Any]] = []

        for dnum, times in by_driver.items():
            if not times:
                continue
            med = statistics.median(times)
            filtered = [t for t in times if 0.90 * med <= t <= 1.07 * med] if clean_air_only else times
            if not filtered:
                filtered = times
            meta = driver_lookup.get(
                dnum,
                {"driver_code": f"D{dnum}", "driver_name": f"Car #{dnum}", "team_name": "Team", "team_colour": "94A3B8"},
            )
            distributions.append(
                {
                    "driver_number": dnum,
                    "driver_code": meta["driver_code"],
                    "driver_name": meta["driver_name"],
                    "team_colour": f"#{meta['team_colour']}",
                    "median_pace": round(statistics.median(filtered), 3),
                    "mean_pace": round(statistics.mean(filtered), 3),
                    "best_lap": round(min(filtered), 3),
                    "std_dev": round(statistics.pstdev(filtered), 3) if len(filtered) > 1 else 0.0,
                    "clean_laps_count": len(filtered),
                    "total_laps_count": len(times),
                }
            )

            drv_laps = sorted(lap_series.get(dnum, []), key=lambda x: x["lap"])
            for pt in drv_laps:
                if clean_air_only and (pt["time"] > med * 1.07 or pt["time"] < med * 0.90):
                    continue
                lap_pace_series.append(
                    {
                        "lap": pt["lap"],
                        "driver_number": dnum,
                        "driver_code": meta["driver_code"],
                        "lap_time": round(pt["time"], 3),
                    }
                )

            # Build degradation from driver's longest green-flag stint so heavy-fuel & soft late stints never mix
            drv_stints = sorted(stints_by_driver.get(dnum, []), key=lambda x: x.lap_start)
            longest_stint = max(
                drv_stints,
                key=lambda s: s.lap_end - s.lap_start,
                default=None,
            )
            for pt in drv_laps:
                if clean_air_only and (pt["time"] > med * 1.07 or pt["time"] < med * 0.90):
                    continue
                lap_n = pt["lap"]
                if longest_stint is not None:
                    if not (longest_stint.lap_start <= lap_n <= longest_stint.lap_end):
                        continue
                    tyre_age = (lap_n - longest_stint.lap_start) + 1 + max(0, int(longest_stint.tyre_age_at_start))
                    compound = longest_stint.compound
                else:
                    tyre_age = lap_n
                    compound = "UNKNOWN"
                if 1 <= tyre_age <= 40:
                    degradation_curves.append(
                        {
                            "tyre_age": tyre_age,
                            "driver_number": dnum,
                            "driver_code": meta["driver_code"],
                            "compound": compound,
                            "lap_time": round(pt["time"], 3),
                        }
                    )

        distributions.sort(key=lambda x: x["median_pace"])

        return {
            "season": season,
            "round": round_num,
            "session_key": laps_resp.session_key,
            "telemetry_available": True,
            "era_notice": None,
            "clean_air_only": clean_air_only,
            "drivers": [
                {
                    "driver_number": d["driver_number"],
                    "driver_code": d["driver_code"],
                    "driver_name": d["driver_name"],
                    "team_colour": d["team_colour"],
                }
                for d in distributions
            ],
            "lap_distributions": distributions,
            "lap_pace_series": lap_pace_series,
            "degradation_curves": degradation_curves,
            "stints": [s.model_dump() for s in stints_resp.stints[:44]],
            "gap_evolution": [g.model_dump() for g in gaps_resp.intervals[:160]],
            "position_evolution": [p.model_dump() for p in pos_resp.positions[:220]],
        }

    async def get_telemetry_dominance(
        self,
        season: int,
        round_num: int,
        d1: int,
        d2: int,
        lap: Optional[int] = None,
    ) -> Dict[str, Any]:
        """
        Tab B: Real OpenF1 Car Telemetry & Track Dominance (2023–2026).
        Falls back cleanly only if OpenF1 car_data cannot be retrieved for that session/lap.
        """
        if season < settings.TELEMETRY_MIN_SEASON or season > settings.CURRENT_SEASON:
            return {
                "season": season,
                "round": round_num,
                "telemetry_available": False,
                "era_notice": f"Car telemetry traces and track dominance are available for {settings.TELEMETRY_MIN_SEASON}–{settings.CURRENT_SEASON} seasons.",
                "trace": [],
                "mini_sectors": [],
            }

        cache_key = f"analytics:tel:v2:{season}:{round_num}:{d1}:{d2}:{lap or 0}"
        ttl = 86400 if season < settings.CURRENT_SEASON else 21600
        return await self._coalesced(
            cache_key,
            ttl,
            lambda: self._build_telemetry_dominance(season, round_num, d1, d2, lap),
            should_cache=lambda res: res.get("source") == "OpenF1",
        )

    async def _build_telemetry_dominance(
        self,
        season: int,
        round_num: int,
        d1: int,
        d2: int,
        lap: Optional[int],
    ) -> Dict[str, Any]:
        session_key = await race_repo.resolve_openf1_session_key(season, round_num)
        if session_key:
            driver_lookup, laps_all = await asyncio.gather(
                self._get_session_driver_lookup(session_key),
                openf1_client.get_laps(session_key=session_key),
            )
        else:
            driver_lookup = await self._get_session_driver_lookup(None)
            laps_all = []
        m1 = driver_lookup.get(d1, {"driver_code": f"D{d1}", "driver_name": f"Driver #{d1}", "team_colour": "27F4D2"})
        m2 = driver_lookup.get(d2, {"driver_code": f"D{d2}", "driver_name": f"Driver #{d2}", "team_colour": "E8002D"})

        lap1 = lap if (lap and lap > 0) else None
        lap2 = lap if (lap and lap > 0) else None
        raw1: List[Dict[str, Any]] = []
        raw2: List[Dict[str, Any]] = []
        pit_warning: Optional[str] = None
        if session_key:
            try:
                if lap1 is None:
                    def _best_clean_lap(num: int) -> int:
                        cand = [
                            x for x in laps_all
                            if x.get("driver_number") == num
                            and not x.get("is_pit_out_lap")
                            and isinstance(x.get("lap_duration"), (int, float))
                            and float(x["lap_duration"]) > 40
                            and int(x.get("lap_number") or 0) > 1
                        ]
                        if not cand:
                            return 15
                        return int(min(cand, key=lambda x: float(x["lap_duration"]))["lap_number"])
                    lap1 = _best_clean_lap(d1)
                    lap2 = _best_clean_lap(d2)
                else:
                    l1_rows = [x for x in laps_all if x.get("driver_number") == d1 and int(x.get("lap_number") or 0) == lap1]
                    l2_rows = [x for x in laps_all if x.get("driver_number") == d2 and int(x.get("lap_number") or 0) == lap2]
                    pit_flags = []
                    if l1_rows and l1_rows[0].get("is_pit_out_lap"):
                        pit_flags.append(m1["driver_code"])
                    if l2_rows and l2_rows[0].get("is_pit_out_lap"):
                        pit_flags.append(m2["driver_code"])
                    if pit_flags:
                        pit_warning = f"Lap {lap1} includes a pit out-lap for {', '.join(pit_flags)}; select Fastest Lap mode or another racing lap for pure pace telemetry."

                def _lap_car_coro(dnum: int, lnum: int):
                    row = next(
                        (x for x in laps_all if x.get("driver_number") == dnum and int(x.get("lap_number") or 0) == lnum),
                        None,
                    )
                    if row and row.get("date_start"):
                        dt_end_str = None
                        dur = row.get("lap_duration")
                        if dur:
                            try:
                                dt_start = datetime.fromisoformat(str(row["date_start"]).replace("Z", "+00:00"))
                                dt_end_str = (dt_start + timedelta(seconds=float(dur))).isoformat()
                            except Exception:
                                dt_end_str = None
                        return openf1_client.get_car_data(
                            session_key=session_key,
                            driver_number=dnum,
                            date_start=row["date_start"],
                            date_end=dt_end_str,
                        )
                    return openf1_client.get_lap_car_data(session_key, dnum, lnum)

                raw1, raw2 = await asyncio.gather(
                    _lap_car_coro(d1, lap1),
                    _lap_car_coro(d2, lap2),
                )
            except Exception as exc:
                logger.debug("OpenF1 lap car_data fetch fallback: %s", exc)

        target_lap = lap1 or 15
        bins1 = _resample_car_data(raw1, samples=120) if raw1 else []
        bins2 = _resample_car_data(raw2, samples=120) if raw2 else []

        trace: List[Dict[str, Any]] = []
        data_source = "OpenF1"
        if bins1 and bins2:
            for p1, p2 in zip(bins1, bins2):
                trace.append(
                    {
                        "distance_m": p1["dist_m"],
                        "d1_speed": p1["speed"],
                        "d2_speed": p2["speed"],
                        "d1_throttle": p1["throttle"],
                        "d2_throttle": p2["throttle"],
                        "d1_brake": p1["brake"],
                        "d2_brake": p2["brake"],
                        "d1_gear": p1["gear"],
                        "d2_gear": p2["gear"],
                        "d1_rpm": p1["rpm"],
                        "d2_rpm": p2["rpm"],
                        "d1_drs": p1["drs"],
                        "d2_drs": p2["drs"],
                        "delta_time": round(p2["elapsed_s"] - p1["elapsed_s"], 3),
                    }
                )
        else:
            data_source = "Simulated Fallback"
            track_len = 5281
            samples = 120
            step = track_len / samples
            t1 = 0.0
            t2 = 0.0
            for i in range(samples + 1):
                dist = round(i * step, 1)
                progress = i / samples
                phase = math.sin(progress * 6 * math.pi)
                is_corner = phase < -0.25
                base_spd = 108 + abs(phase) * 48 if is_corner else 285 + math.cos(progress * 5 * math.pi) * 42
                spd1 = int(max(65, min(348, base_spd + math.sin(progress * 11.0 + (d1 % 5)) * 7)))
                spd2 = int(max(65, min(348, base_spd + math.cos(progress * 9.5 + (d2 % 5)) * 7)))
                thr1 = 28 if is_corner else 100
                thr2 = 34 if is_corner else 100
                brk1 = 85 if (-0.45 < phase < -0.25) else 0
                brk2 = 80 if (-0.48 < phase < -0.25) else 0
                t1 += step / (max(25, spd1) * (1000.0 / 3600.0))
                t2 += step / (max(25, spd2) * (1000.0 / 3600.0))
                trace.append(
                    {
                        "distance_m": dist,
                        "d1_speed": spd1,
                        "d2_speed": spd2,
                        "d1_throttle": thr1,
                        "d2_throttle": thr2,
                        "d1_brake": brk1,
                        "d2_brake": brk2,
                        "d1_gear": max(2, min(8, int(spd1 / 41))),
                        "d2_gear": max(2, min(8, int(spd2 / 41))),
                        "d1_rpm": int(9200 + (spd1 / 348.0) * 3100),
                        "d2_rpm": int(9150 + (spd2 / 348.0) * 3100),
                        "d1_drs": 1 if (0.18 <= progress <= 0.30 or 0.68 <= progress <= 0.84) else 0,
                        "d2_drs": 1 if (0.18 <= progress <= 0.30 or 0.68 <= progress <= 0.84) else 0,
                        "delta_time": round(t2 - t1, 3),
                    }
                )

        mini_sectors: List[Dict[str, Any]] = []
        chunk = max(1, len(trace) // 12)
        for seg in range(12):
            sub = trace[seg * chunk : (seg + 1) * chunk] or [trace[-1]]
            avg1 = sum(p["d1_speed"] for p in sub) / len(sub)
            avg2 = sum(p["d2_speed"] for p in sub) / len(sub)
            dominant = m1["driver_code"] if avg1 >= avg2 else m2["driver_code"]
            color = f"#{m1['team_colour']}" if avg1 >= avg2 else f"#{m2['team_colour']}"
            mini_sectors.append(
                {
                    "sector_index": seg + 1,
                    "label": f"S{(seg // 4) + 1}-T{seg + 1}",
                    "dominant_driver": dominant,
                    "color": color,
                    "speed_diff_kmh": round(avg1 - avg2, 1),
                    "start_m": sub[0]["distance_m"],
                    "end_m": sub[-1]["distance_m"],
                }
            )

        return {
            "season": season,
            "round": round_num,
            "lap": target_lap,
            "lap1": lap1,
            "lap2": lap2,
            "mode": "same_lap" if (lap and lap > 0) else "fastest_lap",
            "source": data_source,
            "telemetry_available": True,
            "era_notice": (
                pit_warning
                if data_source == "OpenF1"
                else "Recorded car telemetry unavailable for that specific car/lap on OpenF1; showing estimated trace."
            ),
            "driver1": {"driver_number": d1, "driver_code": m1["driver_code"], "driver_name": m1["driver_name"], "color": f"#{m1['team_colour']}"},
            "driver2": {"driver_number": d2, "driver_code": m2["driver_code"], "driver_name": m2["driver_name"], "color": f"#{m2['team_colour']}"},
            "drivers": [
                {"driver_number": num, "driver_code": info["driver_code"], "driver_name": info["driver_name"], "team_colour": f"#{info['team_colour']}"}
                for num, info in sorted(driver_lookup.items())
            ],
            "trace": trace,
            "mini_sectors": mini_sectors,
        }

    @staticmethod
    def _is_finished_status(status_str: str) -> bool:
        s = status_str.lower()
        return "finished" in s or "lap" in s or s == "lapped"

    @staticmethod
    def _matches_driver(drv: Dict[str, Any], target: str) -> bool:
        t = target.strip().lower()
        if not t:
            return False
        did = str(drv.get("driverId", "")).lower()
        code = str(drv.get("code", "")).lower()
        family = str(drv.get("familyName", "")).lower()
        return t in (did, code, family) or did.endswith(f"_{t}")

    @staticmethod
    def _round_num(race_dict: Dict[str, Any], fallback: int = 0) -> int:
        try:
            return int(race_dict.get("round", fallback))
        except (TypeError, ValueError):
            return fallback

    async def _get_season_h2h_inputs(self, season: int) -> Dict[str, Any]:
        """Fetch all seasonal datasets needed for H2H concurrently once per season."""
        ttl = 86400 if season < settings.CURRENT_SEASON else 21600
        return await self._coalesced(
            f"analytics:h2h_inputs:v2:{season}",
            ttl,
            lambda: self._fetch_season_h2h_inputs(season),
            should_cache=lambda bundle: bool(bundle.get("races")),
        )

    async def _fetch_season_h2h_inputs(self, season: int) -> Dict[str, Any]:
        s_str = str(season)
        if season >= 2021:
            races, quali, sprints, std_tuple = await asyncio.gather(
                race_repo.get_season_results(s_str),
                race_repo.get_season_qualifying(s_str),
                race_repo.get_season_sprints(s_str),
                standings_repo.get_driver_standings(s_str),
            )
        elif season >= 1994:
            races, quali, std_tuple = await asyncio.gather(
                race_repo.get_season_results(s_str),
                race_repo.get_season_qualifying(s_str),
                standings_repo.get_driver_standings(s_str),
            )
            sprints = []
        else:
            races, std_tuple = await asyncio.gather(
                race_repo.get_season_results(s_str),
                standings_repo.get_driver_standings(s_str),
            )
            quali, sprints = [], []
        _, std_drivers, std_note = std_tuple
        return {
            "races": races or [],
            "quali": quali or [],
            "sprints": sprints or [],
            "std_drivers": std_drivers or [],
            "std_note": std_note,
        }

    async def get_head_to_head(
        self, season: int, d1_id: str, d2_id: str
    ) -> Dict[str, Any]:
        """Tab C: Driver & Constructor H2H (1950–2026) with cached response & concurrent season index."""
        if d1_id.strip().casefold() == d2_id.strip().casefold():
            raise SameDriverComparison("Select two different drivers.")
        cache_key = f"analytics:h2h:v4:{season}:{d1_id}:{d2_id}"
        ttl = 86400 if season < settings.CURRENT_SEASON else 21600
        return await self._coalesced(
            cache_key,
            ttl,
            lambda: self._build_head_to_head(season, d1_id, d2_id),
            should_cache=lambda res: res.get("data_source") == "jolpica",
        )

    async def _build_head_to_head(
        self, season: int, d1_id: str, d2_id: str
    ) -> Dict[str, Any]:
        bundle = await self._get_season_h2h_inputs(season)
        races = bundle["races"]
        quali = bundle["quali"]
        sprints = bundle["sprints"]
        std_drivers = bundle["std_drivers"]
        std_note = bundle["std_note"]

        # Check aliases against the same-season identities before counting any results.
        roster = [
            {"driverId": driver["driver_id"], "code": driver.get("driver_code"), "familyName": driver.get("family_name")}
            for driver in std_drivers
        ]
        for events, result_key in ((races, "Results"), (quali, "QualifyingResults"), (sprints, "SprintResults")):
            roster.extend(result.get("Driver", {}) for event in events for result in event.get(result_key, []))
        if any(self._matches_driver(driver, d1_id) and self._matches_driver(driver, d2_id) for driver in roster):
            raise SameDriverComparison("Select two different drivers.")

        def _empty(did: str) -> Dict[str, Any]:
            return {
                "driver_id": did,
                "name": did.replace("_", " ").title(),
                "code": did[:3].upper(),
                "constructor": "Unknown",
                "constructor_id": "",
                "points": 0.0,
                "wins": 0,
                "podiums": 0,
                "poles": 0,
                "fastest_laps": 0,
                "dnfs": 0,
                "starts": 0,
                "best_finish": None,
                "grid_positions": [],
                "finish_positions": [],
                "positions_gained": [],
                "round_points": [],
            }

        k1 = d1_id.lower()
        k2 = d2_id.lower()
        stats = {k1: _empty(d1_id), k2: _empty(d2_id)}
        quali_h2h = {k1: 0, k2: 0}
        race_h2h = {k1: 0, k2: 0}
        quali_ties = 0
        race_ties = 0

        sprint_by_round: Dict[int, Dict[str, float]] = {}
        for s_race in sprints or []:
            rnd = self._round_num(s_race)
            for sres in s_race.get("SprintResults", []):
                drv = sres.get("Driver", {})
                pts = float(sres.get("points", 0.0) or 0.0)
                for target in (k1, k2):
                    if self._matches_driver(drv, target):
                        sprint_by_round.setdefault(rnd, {})[target] = (
                            sprint_by_round.get(rnd, {}).get(target, 0.0) + pts
                        )

        quali_by_round: Dict[int, Dict[str, int]] = {}
        for q_race in quali or []:
            rnd = self._round_num(q_race)
            q_pos: Dict[str, int] = {}
            for qr in q_race.get("QualifyingResults", []):
                drv = qr.get("Driver", {})
                pos_val = int(qr.get("position", 20) or 20)
                for target in (k1, k2):
                    if target not in q_pos and self._matches_driver(drv, target):
                        q_pos[target] = pos_val
                        if pos_val == 1:
                            stats[target]["poles"] += 1
            quali_by_round[rnd] = q_pos
            if k1 in q_pos and k2 in q_pos:
                if q_pos[k1] < q_pos[k2]:
                    quali_h2h[k1] += 1
                elif q_pos[k2] < q_pos[k1]:
                    quali_h2h[k2] += 1
                else:
                    quali_ties += 1

        round_by_round: List[Dict[str, Any]] = []
        if races:
            for idx, r in enumerate(sorted(races, key=lambda x: self._round_num(x)), start=1):
                rnd = self._round_num(r, idx)
                round_pos: Dict[str, int] = {}
                s_round = sprint_by_round.get(rnd, {})
                round_entry: Dict[str, Any] = {
                    "round": rnd,
                    "race_name": r.get("raceName", f"Round {rnd}"),
                    "date": r.get("date"),
                    "d1_quali": None,
                    "d2_quali": None,
                    "d1_grid": None,
                    "d2_grid": None,
                    "d1_finish": None,
                    "d2_finish": None,
                    "d1_status": None,
                    "d2_status": None,
                    "d1_points": 0.0,
                    "d2_points": 0.0,
                    "d1_sprint_points": s_round.get(k1, 0.0),
                    "d2_sprint_points": s_round.get(k2, 0.0),
                    "d1_cumulative": round(stats[k1]["points"], 1),
                    "d2_cumulative": round(stats[k2]["points"], 1),
                    "quali_winner": None,
                    "race_winner": None,
                }
                seen_in_round = set()
                for res in r.get("Results", []):
                    drv = res.get("Driver", {})
                    matched_key = None
                    for target in (k1, k2):
                        if self._matches_driver(drv, target):
                            matched_key = target
                            break
                    if not matched_key:
                        continue

                    seen_in_round.add(matched_key)
                    st = stats[matched_key]
                    st["driver_id"] = drv.get("driverId") or st["driver_id"]
                    st["name"] = f"{drv.get('givenName', '')} {drv.get('familyName', '')}".strip() or st["name"]
                    st["code"] = drv.get("code") or st["code"]
                    cons = res.get("Constructor", {})
                    st["constructor"] = cons.get("name", st["constructor"])
                    st["constructor_id"] = cons.get("constructorId", st["constructor_id"])

                    pts = float(res.get("points", 0.0) or 0.0)
                    sprint_pts = float(s_round.get(matched_key, 0.0) or 0.0)
                    weekend_pts = round(pts + sprint_pts, 1)
                    pos = int(res.get("position", 20) or 20)
                    raw_grid = int(res.get("grid", 0) or 0)
                    grid = raw_grid if raw_grid > 0 else None
                    status_str = str(res.get("status", "Finished"))

                    st["starts"] += 1
                    st["points"] += weekend_pts
                    if pos == 1:
                        st["wins"] += 1
                    if pos <= 3:
                        st["podiums"] += 1
                    if st["best_finish"] is None or pos < st["best_finish"]:
                        st["best_finish"] = pos
                    if raw_grid == 1 and season < 1994:
                        st["poles"] += 1
                    if res.get("FastestLap", {}).get("rank") == "1":
                        st["fastest_laps"] += 1
                    if not self._is_finished_status(status_str):
                        st["dnfs"] += 1

                    if grid is not None:
                        st["grid_positions"].append(grid)
                        st["positions_gained"].append(grid - pos)
                    st["finish_positions"].append(pos)
                    st["round_points"].append({"round": rnd, "race_name": r.get("raceName"), "cumulative_points": round(st["points"], 1)})
                    round_pos[matched_key] = pos

                    prefix = "d1" if matched_key == k1 else "d2"
                    round_entry[f"{prefix}_grid"] = grid
                    round_entry[f"{prefix}_finish"] = pos
                    round_entry[f"{prefix}_status"] = status_str
                    round_entry[f"{prefix}_points"] = weekend_pts
                    round_entry[f"{prefix}_cumulative"] = round(st["points"], 1)

                # Credit any Sprint points on a weekend even if GP entry wasn't matched
                for target, prefix in ((k1, "d1"), (k2, "d2")):
                    if target not in seen_in_round and s_round.get(target, 0.0) > 0:
                        s_pts = float(s_round[target])
                        stats[target]["points"] += s_pts
                        round_entry[f"{prefix}_points"] = s_pts
                        round_entry[f"{prefix}_cumulative"] = round(stats[target]["points"], 1)
                        stats[target]["round_points"].append({"round": rnd, "race_name": r.get("raceName"), "cumulative_points": round(stats[target]["points"], 1)})

                q_round = quali_by_round.get(rnd, {})
                round_entry["d1_quali"] = round_entry["d1_grid"] if season < 1994 else q_round.get(k1)
                round_entry["d2_quali"] = round_entry["d2_grid"] if season < 1994 else q_round.get(k2)
                if k1 in q_round and k2 in q_round:
                    if q_round[k1] < q_round[k2]:
                        round_entry["quali_winner"] = "d1"
                    elif q_round[k2] < q_round[k1]:
                        round_entry["quali_winner"] = "d2"
                    else:
                        round_entry["quali_winner"] = "tie"
                elif season < 1994 and round_entry["d1_grid"] and round_entry["d2_grid"]:
                    g1 = int(round_entry["d1_grid"])
                    g2 = int(round_entry["d2_grid"])
                    if g1 < g2:
                        quali_h2h[k1] += 1
                        round_entry["quali_winner"] = "d1"
                    elif g2 < g1:
                        quali_h2h[k2] += 1
                        round_entry["quali_winner"] = "d2"
                    else:
                        quali_ties += 1
                        round_entry["quali_winner"] = "tie"

                if k1 in round_pos and k2 in round_pos:
                    if round_pos[k1] < round_pos[k2]:
                        race_h2h[k1] += 1
                        round_entry["race_winner"] = "d1"
                    elif round_pos[k2] < round_pos[k1]:
                        race_h2h[k2] += 1
                        round_entry["race_winner"] = "d2"
                    else:
                        race_ties += 1
                        round_entry["race_winner"] = "tie"

                round_by_round.append(round_entry)

        data_source = "jolpica" if races else "unavailable"
        if not races:
            for target in (k1, k2):
                match = next(
                    (
                        x
                        for x in std_drivers
                        if target in (x["driver_id"].lower(), x["driver_code"].lower(), x["family_name"].lower())
                    ),
                    None,
                )
                if match:
                    data_source = "snapshot"
                    st = stats[target]
                    st["driver_id"] = match["driver_id"]
                    st["name"] = f"{match['given_name']} {match['family_name']}"
                    st["code"] = match["driver_code"]
                    st["constructor"] = match["constructor_name"]
                    st["constructor_id"] = match.get("constructor_id", "")
                    st["points"] = float(match["points"])
                    st["wins"] = int(match["wins"])
                    st["season_total_available"] = True

        official_std_valid = bool(std_drivers) and not (std_note and "2026 baseline" in std_note)

        def _find_official_points(st: Dict[str, Any]) -> Optional[float]:
            if not official_std_valid:
                return None
            did_l = str(st["driver_id"]).lower()
            code_l = str(st["code"]).lower()
            for item in std_drivers:
                sdid = str(item.get("driver_id", "")).lower()
                scode = str(item.get("driver_code", "")).lower()
                if did_l == sdid or (code_l and code_l == scode):
                    return float(item.get("points", 0.0) or 0.0)
            return None

        def _finalize(st: Dict[str, Any]) -> Dict[str, Any]:
            starts = max(1, st["starts"])
            avg_grid = round(sum(st["grid_positions"]) / len(st["grid_positions"]), 2) if st["grid_positions"] else None
            avg_finish = round(sum(st["finish_positions"]) / len(st["finish_positions"]), 2) if st["finish_positions"] else None
            gains = st["positions_gained"]
            gross_pts = round(st["points"], 1)
            off_pts = _find_official_points(st)
            return {
                "driver_id": st["driver_id"],
                "name": st["name"],
                "code": st["code"],
                "constructor": st["constructor"],
                "constructor_id": st["constructor_id"],
                "points": round(off_pts, 1) if (season < 1991 and off_pts is not None) else gross_pts,
                "gross_points": gross_pts,
                "wins": st["wins"],
                "podiums": st["podiums"],
                "poles": st["poles"],
                "fastest_laps": st["fastest_laps"],
                "best_finish": st["best_finish"],
                "dnfs": st["dnfs"],
                "starts": st["starts"],
                "reliability_pct": round(((starts - st["dnfs"]) / starts) * 100.0, 1) if st["starts"] > 0 else None,
                "avg_grid": avg_grid,
                "avg_finish": avg_finish,
                "avg_positions_gained": round(sum(gains) / len(gains), 2) if gains else None,
                "round_points": st["round_points"],
            }

        fin1 = _finalize(stats[k1])
        fin2 = _finalize(stats[k2])
        if not races:
            for target, finalized in ((k1, fin1), (k2, fin2)):
                for field in ("gross_points", "starts", "podiums", "poles", "fastest_laps", "dnfs",
                              "avg_grid", "avg_finish", "avg_positions_gained", "reliability_pct"):
                    finalized[field] = None
                if not stats[target].get("season_total_available"):
                    finalized["points"] = finalized["wins"] = None
        scoring_note = None
        if races and season < 1991 and (fin1["points"] != fin1["gross_points"] or fin2["points"] != fin2["gross_points"]):
            scoring_note = "Official FIA championship total reflects pre-1991 best-N dropped rounds rule; progression chart traces gross race points scored."

        return {
            "season": season,
            "data_source": data_source,
            "scoring_note": scoring_note,
            "driver1": fin1,
            "driver2": fin2,
            "qualifying_h2h": {d1_id: quali_h2h[k1], d2_id: quali_h2h[k2]},
            "race_h2h": {d1_id: race_h2h[k1], d2_id: race_h2h[k2]},
            "quali_ties": quali_ties,
            "race_ties": race_ties,
            "round_by_round": round_by_round,
        }

    async def get_teammate_h2h_grid(self, season: int = 2026) -> Dict[str, Any]:
        """All-constructor teammate H2H matrix with accurate constructor-scoped GP + Sprint points."""
        target_season = min(max(season, 1958), settings.CURRENT_SEASON)
        cache_key = f"analytics:teammates:v3:{target_season}"
        ttl = 86400 if target_season < settings.CURRENT_SEASON else 21600
        return await self._coalesced(
            cache_key,
            ttl,
            lambda: self._build_teammate_h2h_grid(target_season),
            should_cache=lambda res: res.get("data_source") == "jolpica",
        )

    async def _build_teammate_h2h_grid(self, target_season: int) -> Dict[str, Any]:
        s_str = str(target_season)
        if target_season >= 2021:
            races, quali, sprints, c_tuple, d_tuple = await asyncio.gather(
                race_repo.get_season_results(s_str),
                race_repo.get_season_qualifying(s_str),
                race_repo.get_season_sprints(s_str),
                standings_repo.get_constructor_standings(s_str),
                standings_repo.get_driver_standings(s_str),
            )
        elif target_season >= 1994:
            races, quali, c_tuple, d_tuple = await asyncio.gather(
                race_repo.get_season_results(s_str),
                race_repo.get_season_qualifying(s_str),
                standings_repo.get_constructor_standings(s_str),
                standings_repo.get_driver_standings(s_str),
            )
            sprints = []
        else:
            races, c_tuple, d_tuple = await asyncio.gather(
                race_repo.get_season_results(s_str),
                standings_repo.get_constructor_standings(s_str),
                standings_repo.get_driver_standings(s_str),
            )
            quali, sprints = [], []
        _, constructors, c_note = c_tuple
        rnd, driver_standings, d_note = d_tuple

        standings_pts = {str(d.get("driver_id", "")).lower(): float(d.get("points", 0.0) or 0.0) for d in driver_standings}
        team_drivers: Dict[str, Dict[str, Dict[str, Any]]] = {}
        team_names: Dict[str, str] = {}

        # Track per-round finishing & qualifying positions keyed by (constructor_id, round)
        race_round_pos: Dict[Tuple[str, int], Dict[str, int]] = {}
        quali_round_pos: Dict[Tuple[str, int], Dict[str, int]] = {}

        for r in races or []:
            r_num = self._round_num(r)
            for res in r.get("Results", []):
                drv = res.get("Driver", {})
                cons = res.get("Constructor", {})
                did = str(drv.get("driverId", "")).lower()
                cid = str(cons.get("constructorId", "")).lower()
                if not did or not cid:
                    continue
                team_names.setdefault(cid, cons.get("name", cid.title()))
                entry = team_drivers.setdefault(cid, {}).setdefault(
                    did,
                    {
                        "driver_id": did,
                        "code": drv.get("code") or did[:3].upper(),
                        "name": f"{drv.get('givenName', '')} {drv.get('familyName', '')}".strip(),
                        "number": int(res.get("number", 0) or 0),
                        "points": 0.0,
                        "wins": 0,
                        "podiums": 0,
                        "poles": 0,
                        "fastest_laps": 0,
                        "dnfs": 0,
                        "starts": 0,
                        "grids": [],
                        "finishes": [],
                    },
                )
                pos = int(res.get("position", 20) or 20)
                raw_grid = int(res.get("grid", 0) or 0)
                grid = raw_grid if raw_grid > 0 else pos
                entry["starts"] += 1
                entry["points"] += float(res.get("points", 0.0) or 0.0)
                if pos == 1:
                    entry["wins"] += 1
                if pos <= 3:
                    entry["podiums"] += 1
                if res.get("FastestLap", {}).get("rank") == "1":
                    entry["fastest_laps"] += 1
                if not self._is_finished_status(str(res.get("status", "Finished"))):
                    entry["dnfs"] += 1
                entry["grids"].append(grid)
                entry["finishes"].append(pos)
                race_round_pos.setdefault((cid, r_num), {})[did] = pos

        for s_race in sprints or []:
            for sres in s_race.get("SprintResults", []):
                drv = sres.get("Driver", {})
                cons = sres.get("Constructor", {})
                did = str(drv.get("driverId", "")).lower()
                cid = str(cons.get("constructorId", "")).lower()
                if cid in team_drivers and did in team_drivers[cid]:
                    team_drivers[cid][did]["points"] += float(sres.get("points", 0.0) or 0.0)

        for q_race in quali or []:
            r_num = self._round_num(q_race)
            for qr in q_race.get("QualifyingResults", []):
                drv = qr.get("Driver", {})
                cons = qr.get("Constructor", {})
                did = str(drv.get("driverId", "")).lower()
                cid = str(cons.get("constructorId", "")).lower()
                if not did or not cid:
                    continue
                pos = int(qr.get("position", 20) or 20)
                quali_round_pos.setdefault((cid, r_num), {})[did] = pos
                if cid in team_drivers and did in team_drivers[cid] and pos == 1:
                    team_drivers[cid][did]["poles"] += 1

        # Fallback to season snapshot/standings if upstream race results unavailable
        using_snapshot = False
        if not team_drivers:
            using_snapshot = True
            for d in driver_standings:
                cid = str(d.get("constructor_id", "")).lower()
                did = str(d.get("driver_id", "")).lower()
                if not cid or not did:
                    continue
                team_names.setdefault(cid, d.get("constructor_name", cid.title()))
                team_drivers.setdefault(cid, {})[did] = {
                    "driver_id": did,
                    "code": d.get("driver_code") or did[:3].upper(),
                    "name": f"{d.get('given_name', '')} {d.get('family_name', '')}".strip(),
                    "number": int(d.get("driver_number", 0) or 0),
                    "points": float(d.get("points", 0.0) or 0.0),
                    "wins": int(d.get("wins", 0) or 0),
                    "podiums": int(d.get("podiums", 0) or 0),
                    "poles": 0,
                    "fastest_laps": 0,
                    "dnfs": 0,
                    "starts": rnd or (23 if target_season == 2026 else 0),
                    "grids": [],
                    "finishes": [],
                }

        c_rank = {
            str(c.get("constructor_id", "")).lower(): (
                int(c.get("position", 99) or 99),
                float(c.get("points", 0.0) or 0.0),
                c.get("constructor_name", ""),
            )
            for c in constructors
        }

        def _compact_drv(d: Dict[str, Any]) -> Dict[str, Any]:
            starts = d["starts"]
            pts = standings_pts.get(d["driver_id"], d["points"]) if using_snapshot else d["points"]
            return {
                "driver_id": d["driver_id"],
                "code": d["code"],
                "name": d["name"],
                "number": d["number"],
                "points": round(pts, 1),
                "wins": d["wins"],
                "podiums": d["podiums"],
                "poles": d["poles"],
                "fastest_laps": d["fastest_laps"],
                "dnfs": d["dnfs"],
                "starts": starts,
                "avg_grid": round(sum(d["grids"]) / len(d["grids"]), 1) if d["grids"] else None,
                "avg_finish": round(sum(d["finishes"]) / len(d["finishes"]), 1) if d["finishes"] else None,
                "reliability_pct": round(((starts - d["dnfs"]) / max(1, starts)) * 100.0, 1) if starts > 0 else 100.0,
            }

        matchups: List[Dict[str, Any]] = []
        sorted_cids = sorted(
            team_drivers.keys(),
            key=lambda cid: (c_rank.get(cid, (99, 0.0, ""))[0], -sum(x["points"] for x in team_drivers[cid].values())),
        )
        for cid in sorted_cids:
            pair = sorted(
                team_drivers[cid].values(),
                key=lambda x: (-x["starts"], -x["points"], -standings_pts.get(x["driver_id"], 0.0)),
            )
            if len(pair) < 2:
                continue
            pair = sorted(pair[:2], key=lambda x: (-x["points"], -x["starts"]))
            d1, d2 = pair[0], pair[1]
            id1, id2 = d1["driver_id"], d2["driver_id"]

            r_d1 = r_d2 = r_shared = 0
            for (rcid, _), pos_map in race_round_pos.items():
                if rcid == cid and id1 in pos_map and id2 in pos_map:
                    r_shared += 1
                    if pos_map[id1] < pos_map[id2]:
                        r_d1 += 1
                    elif pos_map[id2] < pos_map[id1]:
                        r_d2 += 1

            q_d1 = q_d2 = q_shared = 0
            for (qcid, _), q_map in quali_round_pos.items():
                if qcid == cid and id1 in q_map and id2 in q_map:
                    q_shared += 1
                    if q_map[id1] < q_map[id2]:
                        q_d1 += 1
                    elif q_map[id2] < q_map[id1]:
                        q_d2 += 1

            c_pos, c_pts, c_label = c_rank.get(cid, (len(matchups) + 1, round(d1["points"] + d2["points"], 1), team_names[cid]))
            matchups.append(
                {
                    "constructor_id": cid,
                    "constructor_name": c_label or team_names.get(cid, cid.title()),
                    "constructor_position": c_pos,
                    "constructor_points": c_pts,
                    "qualifying_h2h": {"d1": q_d1, "d2": q_d2, "shared_rounds": q_shared},
                    "race_h2h": {"d1": r_d1, "d2": r_d2, "shared_rounds": r_shared},
                    "driver1": _compact_drv(d1),
                    "driver2": _compact_drv(d2),
                }
            )

        return {
            "season": target_season,
            "total_rounds": len(races) if races else (rnd or 23),
            "data_source": "jolpica" if races else "snapshot",
            "note": d_note or c_note,
            "matchups": matchups,
        }

    async def get_season_explorer(self, season: int, era: str = "all") -> Dict[str, Any]:
        """Tab D: Season & Era Explorer (1950–2026) real cumulative GP + Sprint battle & racecraft matrix."""
        cache_key = f"analytics:explorer:v3:{season}:{era}"
        ttl = 86400 if season < settings.CURRENT_SEASON else 21600
        return await self._coalesced(
            cache_key,
            ttl,
            lambda: self._build_season_explorer(season, era),
            should_cache=lambda res: res.get("data_source") == "jolpica",
        )

    async def _build_season_explorer(self, season: int, era: str = "all") -> Dict[str, Any]:
        s_str = str(season)
        if season >= 2021:
            d_tuple, c_tuple, races, sprints = await asyncio.gather(
                standings_repo.get_driver_standings(s_str),
                standings_repo.get_constructor_standings(s_str),
                race_repo.get_season_results(s_str),
                race_repo.get_season_sprints(s_str),
            )
        else:
            d_tuple, c_tuple, races = await asyncio.gather(
                standings_repo.get_driver_standings(s_str),
                standings_repo.get_constructor_standings(s_str),
                race_repo.get_season_results(s_str),
            )
            sprints = []
        rnd, drivers, note = d_tuple
        _, constructors, c_note = c_tuple

        top_drivers = drivers[:10]
        top_codes = [d.get("driver_code") or d.get("driver_id", "DRV")[:3].upper() for d in top_drivers]
        top_ids = {str(d.get("driver_id", "")).lower(): (d.get("driver_code") or d.get("driver_id", "DRV")[:3].upper()) for d in top_drivers}
        top_constructors = constructors[:11]
        top_cnames = [c.get("constructor_name", c.get("constructor_id", "Team")) for c in top_constructors]
        top_cids = {str(c.get("constructor_id", "")).lower(): c.get("constructor_name", "") for c in top_constructors}

        driver_meta = [
            {
                "code": d.get("driver_code") or d.get("driver_id", "DRV")[:3].upper(),
                "driver_id": d.get("driver_id"),
                "name": f"{d.get('given_name', '')} {d.get('family_name', '')}".strip(),
                "constructor_name": d.get("constructor_name"),
                "points": float(d.get("points", 0.0) or 0.0),
                "position": int(d.get("position", 0) or 0),
            }
            for d in top_drivers
        ]
        constructor_meta = [
            {
                "constructor_id": c.get("constructor_id"),
                "name": c.get("constructor_name"),
                "points": float(c.get("points", 0.0) or 0.0),
                "position": int(c.get("position", 0) or 0),
            }
            for c in top_constructors
        ]

        sprint_driver_pts: Dict[int, Dict[str, float]] = {}
        sprint_cons_pts: Dict[int, Dict[str, float]] = {}
        for s_race in sprints or []:
            s_rnd = self._round_num(s_race)
            for sres in s_race.get("SprintResults", []):
                drv = sres.get("Driver", {})
                cons = sres.get("Constructor", {})
                did = str(drv.get("driverId", "")).lower()
                code = top_ids.get(did) or drv.get("code")
                cid = str(cons.get("constructorId", "")).lower()
                cname = top_cids.get(cid) or cons.get("name")
                pts = float(sres.get("points", 0.0) or 0.0)
                if code:
                    sprint_driver_pts.setdefault(s_rnd, {})[code] = (
                        sprint_driver_pts.get(s_rnd, {}).get(code, 0.0) + pts
                    )
                if cname:
                    sprint_cons_pts.setdefault(s_rnd, {})[cname] = (
                        sprint_cons_pts.get(s_rnd, {}).get(cname, 0.0) + pts
                    )

        progression: List[Dict[str, Any]] = []
        constructor_progression: List[Dict[str, Any]] = []
        driver_metrics: Dict[str, Dict[str, Any]] = {}

        if races:
            sorted_races = sorted(races, key=lambda x: self._round_num(x))
            cum_driver: Dict[str, float] = {code: 0.0 for code in top_codes}
            cum_cons: Dict[str, float] = {cname: 0.0 for cname in top_cnames}

            for idx, r in enumerate(sorted_races, start=1):
                r_num = self._round_num(r, idx)
                r_name = r.get("raceName", f"Round {r_num}")
                for res in r.get("Results", []):
                    drv = res.get("Driver", {})
                    cons = res.get("Constructor", {})
                    did = str(drv.get("driverId", "")).lower()
                    code = top_ids.get(did) or drv.get("code")
                    cid = str(cons.get("constructorId", "")).lower()
                    cname = top_cids.get(cid) or cons.get("name")
                    pts = float(res.get("points", 0.0) or 0.0)
                    pos = int(res.get("position", 20) or 20)
                    raw_grid = int(res.get("grid", 0) or 0)
                    grid = raw_grid if raw_grid > 0 else pos
                    finished = self._is_finished_status(str(res.get("status", "Finished")))

                    if code in cum_driver:
                        cum_driver[code] = round(cum_driver[code] + pts, 1)
                    if cname in cum_cons:
                        cum_cons[cname] = round(cum_cons[cname] + pts, 1)

                    if did:
                        dm = driver_metrics.setdefault(did, {"deltas": [], "finishes": [], "starts": 0, "dnfs": 0})
                        dm["starts"] += 1
                        dm["deltas"].append(grid - pos)
                        dm["finishes"].append(pos)
                        if not finished:
                            dm["dnfs"] += 1

                for code, s_pts in sprint_driver_pts.get(r_num, {}).items():
                    if code in cum_driver:
                        cum_driver[code] = round(cum_driver[code] + s_pts, 1)
                for cname, s_pts in sprint_cons_pts.get(r_num, {}).items():
                    if cname in cum_cons:
                        cum_cons[cname] = round(cum_cons[cname] + s_pts, 1)

                d_row: Dict[str, Any] = {"round": r_num, "race_name": r_name}
                d_row.update(cum_driver)
                progression.append(d_row)

                if top_cnames and season >= 1958:
                    c_row: Dict[str, Any] = {"round": r_num, "race_name": r_name}
                    c_row.update(cum_cons)
                    constructor_progression.append(c_row)

            total_rounds = len(sorted_races)
            data_source = "jolpica"
        else:
            total_rounds = rnd or 23
            is_wrong_year_fallback = bool(note and "2026 baseline" in note and season != 2026)
            data_source = "unavailable" if is_wrong_year_fallback else "snapshot"
            if not is_wrong_year_fallback:
                for r_idx in range(1, total_rounds + 1):
                    frac = r_idx / max(1, total_rounds)
                    d_row = {"round": r_idx, "race_name": f"Round {r_idx}"}
                    for d, code in zip(top_drivers, top_codes):
                        d_row[code] = round(float(d.get("points", 0.0) or 0.0) * frac, 1)
                    progression.append(d_row)
                    if top_constructors and season >= 1958:
                        c_row = {"round": r_idx, "race_name": f"Round {r_idx}"}
                        for c in top_constructors:
                            c_row[c.get("constructor_name")] = round(float(c.get("points", 0.0) or 0.0) * frac, 1)
                        constructor_progression.append(c_row)

        racecraft_matrix = []
        for d in drivers[:16]:
            did = str(d.get("driver_id", "")).lower()
            dm = driver_metrics.get(did)
            if dm and dm["starts"] > 0:
                avg_delta = round(sum(dm["deltas"]) / len(dm["deltas"]), 2)
                rel = round(((dm["starts"] - dm["dnfs"]) / dm["starts"]) * 100.0, 1)
                stdev = statistics.pstdev(dm["finishes"]) if len(dm["finishes"]) > 1 else 0.0
                consistency = round(max(40.0, min(99.5, 100.0 - stdev * 6.0)), 1)
            else:
                avg_delta = 0.0
                rel = 100.0
                consistency = None

            racecraft_matrix.append(
                {
                    "driver_id": d.get("driver_id"),
                    "driver_code": d.get("driver_code"),
                    "driver_name": f"{d.get('given_name', '')} {d.get('family_name', '')}".strip(),
                    "constructor_name": d.get("constructor_name"),
                    "position": d.get("position"),
                    "points": d.get("points"),
                    "wins": d.get("wins"),
                    "avg_grid_delta": avg_delta,
                    "finish_consistency": consistency,
                    "reliability_pct": rel,
                }
            )

        era_records = [
            {"era": "new_regs_2026", "label": "2026 Active Aero Era", "champion": "Kimi Antonelli (Mercedes)", "key_stat": "22-car grid; Audi & Cadillac debut"},
            {"era": "ground_effect", "label": "Ground Effect (2022–2025)", "champion": "Verstappen (3x) / Norris (2025)", "key_stat": "Red Bull 19 wins in 2023"},
            {"era": "hybrid_v6", "label": "Turbo-Hybrid V6 (2014–2021)", "champion": "Hamilton (6x) / Rosberg / Verstappen", "key_stat": "Mercedes 8 consecutive WCC titles"},
            {"era": "classic", "label": "Classic & V10/V8 Eras (1950–2013)", "champion": "Schumacher (7x) / Fangio (5x)", "key_stat": "Ferrari 16 Constructors' titles"},
        ]
        if era != "all":
            era_records = [e for e in era_records if e["era"] == era] or era_records

        return {
            "season": season,
            "total_rounds": total_rounds,
            "data_source": data_source,
            "era_notice": note or c_note,
            "top_driver_codes": top_codes,
            "driver_meta": driver_meta,
            "championship_progression": progression,
            "top_constructor_names": top_cnames,
            "constructor_meta": constructor_meta,
            "constructor_progression": constructor_progression,
            "constructors": constructors,
            "racecraft_matrix": racecraft_matrix,
            "era_records": era_records,
        }


analytics_service = AnalyticsService()
