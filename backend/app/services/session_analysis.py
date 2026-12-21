"""Recorded OpenF1 session analysis, independent of the legacy simulation fallbacks."""

import asyncio
from bisect import bisect_right
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from math import isfinite

from app.clients.openf1 import openf1_client
from app.core.config import settings

_sessions_inflight: dict[tuple, asyncio.Future] = {}
_analysis_inflight: dict[tuple, asyncio.Future] = {}


def _timestamp(value):
    if not isinstance(value, str):
        return None
    try:
        date = datetime.fromisoformat(value)
        return date.timestamp() if date.tzinfo else None
    except ValueError:
        return None


def _positive(value):
    if type(value) in (int, float) and isfinite(value) and value > 0:
        return value
    return None


def _positive_int(value):
    return value if type(value) is int and value > 0 else None


def _finished(row):
    end = _timestamp(row.get("date_end"))
    return not row.get("is_cancelled") and end is not None and end <= datetime.now(timezone.utc).timestamp()


def _venue_date(row):
    start = _timestamp(row.get("date_start"))
    offset = row.get("gmt_offset")
    if start is None or not isinstance(offset, str):
        return None
    try:
        hours, minutes, seconds = map(int, offset.lstrip("+-").split(":"))
        delta = timedelta(hours=hours, minutes=minutes, seconds=seconds)
        local = datetime.fromtimestamp(start, timezone.utc) + (-delta if offset.startswith("-") else delta)
        return local.date().isoformat()
    except (ValueError, OverflowError):
        return None


async def get_season_sessions(season: int) -> dict:
    if not settings.TELEMETRY_MIN_SEASON <= season <= settings.CURRENT_SEASON:
        return {
            "meetings": [],
            "era_notice": f"Recorded session analysis is available for {settings.TELEMETRY_MIN_SEASON}–{settings.CURRENT_SEASON}.",
        }

    cache_key = f"analytics:sessions:v2:{season}"
    loop = asyncio.get_running_loop()
    flight_key = (id(loop), cache_key)
    inflight = _sessions_inflight.get(flight_key)
    if inflight is not None and not inflight.done():
        return await asyncio.shield(inflight)

    fut: asyncio.Future = loop.create_future()
    _sessions_inflight[flight_key] = fut
    try:
        meetings, sessions = await asyncio.gather(
            openf1_client.get_meetings(year=season), openf1_client.get_sessions(year=season)
        )
        # Retry only the missing half of an incomplete archive response.
        if meetings and not sessions:
            sessions = await openf1_client.get_sessions(year=season)
        elif sessions and not meetings:
            meetings = await openf1_client.get_meetings(year=season)
        sessions_by_meeting = defaultdict(list)
        for row in sorted(sessions, key=lambda row: _timestamp(row.get("date_start")) or 0):
            if not _finished(row) or not _positive_int(row.get("session_key")):
                continue
            sessions_by_meeting[row.get("meeting_key")].append({
                "key": row["session_key"],
                "name": row.get("session_name") or row.get("session_type") or "Session",
                "date": row.get("date_start"),
                "venue_date": _venue_date(row),
            })

        result = {
            "meetings": [
                {
                    "key": row["meeting_key"],
                    "name": row.get("meeting_name") or row.get("circuit_short_name") or "Grand Prix",
                    "circuit": row.get("circuit_short_name"),
                    "country": row.get("country_name"),
                    "sessions": sessions_by_meeting[row["meeting_key"]],
                }
                for row in sorted(meetings, key=lambda row: _timestamp(row.get("date_start")) or 0, reverse=True)
                if not row.get("is_cancelled") and row.get("meeting_key") in sessions_by_meeting
            ],
            "era_notice": None,
        }
        if not fut.done():
            fut.set_result(result)
        return result
    except BaseException as exc:
        if not fut.done():
            fut.set_exception(exc)
        raise
    finally:
        _sessions_inflight.pop(flight_key, None)


def _timed_values(rows, field, convert):
    timelines = defaultdict(dict)
    for row in rows:
        driver = _positive_int(row.get("driver_number"))
        date = _timestamp(row.get("date"))
        if driver and date is not None:
            timelines[driver][date] = convert(row.get(field))
    return {driver: (sorted(values), values) for driver, values in timelines.items()}


def _value_at(timeline, date):
    if not timeline or date is None:
        return None
    times, values = timeline
    index = bisect_right(times, date) - 1
    return values[times[index]] if index >= 0 else None


def _driver_analysis(number, meta, raw_laps, stints, positions, is_race):
    laps = {}
    for row in raw_laps:
        lap = _positive_int(row.get("lap_number"))
        if not lap:
            continue
        duration = _positive(row.get("lap_duration"))
        start = _timestamp(row.get("date_start"))
        finish = start + duration if start is not None and duration is not None else None
        laps[lap] = {
            "number": lap,
            "time": duration,
            "sectors": [_positive(row.get(f"duration_sector_{i}")) for i in range(1, 4)],
            "speed": _positive(row.get("st_speed")),
            "out_lap": row.get("is_pit_out_lap") is True,
            "position": _value_at(positions, finish),
            "finish_time": round(finish, 3) if is_race and finish is not None else None,
        }
    laps = sorted(laps.values(), key=lambda lap: lap["number"])
    timed = [lap for lap in laps if lap["time"] is not None and not lap["out_lap"]]
    best = min(timed, key=lambda lap: lap["time"], default=None)
    sectors = [min((lap["sectors"][i] for lap in timed if lap["sectors"][i] is not None), default=None) for i in range(3)]
    last_pos = next((lap["position"] for lap in reversed(laps) if lap.get("position") is not None), None)
    return {
        "number": number,
        "code": meta.get("name_acronym") or str(number),
        "name": meta.get("full_name") or f"Car {number}",
        "team": meta.get("team_name"),
        "colour": meta.get("team_colour"),
        "last_position": last_pos,
        "best_lap": best["time"] if best else None,
        "best_lap_number": best["number"] if best else None,
        "best_sectors": sectors,
        "ideal_lap": round(sum(sectors), 3) if None not in sectors else None,
        "top_speed": max((lap["speed"] for lap in timed if lap["speed"] is not None), default=None),
        "laps": laps,
        "stints": stints,
    }


def _classification(row):
    """Keep final results separate from running order and raw (possibly deleted) laps."""
    if not row:
        return None
    status = next((key.upper() for key in ("dsq", "dns", "dnf") if row.get(key) is True), None)
    duration = row.get("duration")
    gap = row.get("gap_to_leader")
    laps = row.get("number_of_laps")
    return {
        "position": _positive_int(row.get("position")) if status not in ("DSQ", "DNS") else None,
        "status": status,
        "laps": laps if type(laps) is int and laps >= 0 else None,
        "duration": _positive(duration),
        "phases": [_positive(t) for t in duration[:3]] if isinstance(duration, list) else [],
        "gap": gap if isinstance(gap, str) or (type(gap) in (float, int) and isfinite(gap)) else None,
        "points": row.get("points"),
    }


async def _grid_for_race(session):
    # OpenF1 may attach the grid to qualifying. Never mix the two grids on a sprint weekend.
    meeting = _positive_int(session.get("meeting_key"))
    year = _positive_int(session.get("year"))
    if not meeting or not year:
        return {}
    sessions, rows = await asyncio.gather(
        openf1_client.get_sessions(year=year), openf1_client.get_starting_grid(meeting_key=meeting)
    )
    qualifying = {"Sprint Qualifying", "Sprint Shootout"} if session.get("session_name") == "Sprint" else {"Qualifying"}
    keys = [session["session_key"]] + [
        s["session_key"] for s in sessions
        if s.get("meeting_key") == meeting and s.get("session_name") in qualifying and s.get("session_key")
    ]
    for key in keys:
        grid = {r.get("driver_number"): _positive_int(r.get("position")) for r in rows if r.get("session_key") == key}
        if grid:
            return grid
    return {}


async def get_session_analysis(session_key: int) -> dict:
    cache_key = f"analytics:session_analysis:v2:{session_key}"
    loop = asyncio.get_running_loop()
    flight_key = (id(loop), cache_key)
    inflight = _analysis_inflight.get(flight_key)
    if inflight is not None and not inflight.done():
        return await asyncio.shield(inflight)

    fut: asyncio.Future = loop.create_future()
    _analysis_inflight[flight_key] = fut
    try:
        sessions = await openf1_client.get_sessions(session_key=session_key)
        session = next((row for row in sessions if row.get("session_key") == session_key), None)
        if not session or not _finished(session):
            empty_res = {"drivers": []}
            if not fut.done():
                fut.set_result(empty_res)
            return empty_res

        is_race = session.get("session_type") == "Race" or session.get("session_name") in ("Sprint", "Race")
        requests = [
            openf1_client.get_drivers(session_key=session_key),
            openf1_client.get_session_result(session_key=session_key),
            openf1_client.get_laps(session_key=session_key),
            openf1_client.get_stints(session_key=session_key),
        ]
        if is_race:
            requests.extend([openf1_client.get_positions(session_key=session_key), _grid_for_race(session)])
        drivers, results, laps, stints, *race_data = await asyncio.gather(*requests)
        positions, starting_grid = race_data if is_race else ([], {})
        classified = {
            r["driver_number"]: _classification(r) for r in results
            if _positive_int(r.get("driver_number")) and r.get("session_key", session_key) == session_key
        }

        position_by_driver = _timed_values(positions, "position", _positive_int)

        metadata = {row.get("driver_number"): row for row in drivers}
        laps_by_driver = defaultdict(list)
        stints_by_driver = defaultdict(list)
        for row in laps:
            if number := _positive_int(row.get("driver_number")):
                laps_by_driver[number].append(row)
        for row in stints:
            number = _positive_int(row.get("driver_number"))
            start = _positive_int(row.get("lap_start"))
            end = _positive_int(row.get("lap_end"))
            if number and start and end and end >= start:
                stints_by_driver[number].append({"start": start, "end": end, "compound": row.get("compound") or "UNKNOWN"})

        grid = []
        for number in dict.fromkeys([*classified, *laps_by_driver]):
            result_row = classified.get(number)
            completed = result_row["laps"] if result_row and is_race else None
            driver_laps = laps_by_driver[number]
            driver_stints = stints_by_driver[number]
            if completed is not None:
                # Timing feeds can include a partial lap after retirement or the chequered flag.
                driver_laps = [lap for lap in driver_laps if 0 < (_positive_int(lap.get("lap_number")) or 0) <= completed]
                driver_stints = [
                    {**stint, "end": min(stint["end"], completed)}
                    for stint in driver_stints if stint["start"] <= completed
                ]
            driver = _driver_analysis(
                number,
                metadata.get(number, {}),
                driver_laps,
                sorted(driver_stints, key=lambda stint: stint["start"]),
                position_by_driver.get(number),
                is_race,
            )
            driver["result"] = result_row
            driver["grid"] = starting_grid.get(number)
            if driver["result"] or driver["laps"]:
                grid.append(driver)
        result = {
            "source": "OpenF1",
            "session_key": session_key,
            "missing": [label for label, rows in (
                ("drivers", drivers), ("classification", classified), ("laps", laps), ("tyre stints", stints),
                ("positions", positions if is_race else True), ("starting grid", starting_grid if is_race else True),
            ) if not rows],
            "drivers": sorted(
                grid,
                key=lambda driver: (
                    (driver["result"] or {}).get("position") or 999,
                    0 if driver["result"] else 1,
                    0 if driver["result"] else (driver["best_lap"] or float("inf")),
                ),
            ),
        }
        if not fut.done():
            fut.set_result(result)
        return result
    except BaseException as exc:
        if not fut.done():
            fut.set_exception(exc)
        raise
    finally:
        _analysis_inflight.pop(flight_key, None)
