"""Historical results are local. More expensive lap timing is fetched separately."""
import asyncio
import json
import logging
import os
import subprocess
import sys
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date
from functools import lru_cache
from math import isfinite
from pathlib import Path
from zipfile import ZipFile

from app.clients.jolpica import jolpica_client
from app.core.cache import cache
from app.core.config import SEED_DATA_DIR
from app.services.session_analysis import get_season_sessions, get_session_analysis

log = logging.getLogger(__name__)
# FastF1's parsing and disk cache are synchronous. Keep them off the web event loop.
_worker = ThreadPoolExecutor(max_workers=1, thread_name_prefix="archive")
_pending = {}


@lru_cache(maxsize=6)
def _season(year):
    with ZipFile(SEED_DATA_DIR / "session-history.zip") as archive:
        return json.loads(archive.read(f"{year}.json"))


def catalog(year):
    return {"source": "F1DB", "meetings": [
        {"key": int(rnd), "name": event["name"], "country": event["country"],
         "circuit": event["circuit"], "date": event["date"], "sessions": [
             {"key": f"{year}/{rnd}/{code}", "name": s["name"], "date": s["date"]}
             for code, s in event["sessions"].items()
         ]}
        for rnd, event in reversed(_season(year).items())
    ]}


def classification(year, rnd, code):
    event = _season(year).get(str(rnd))
    if not event or code not in event["sessions"]:
        return None
    session = event["sessions"][code]
    entries = session["rows"]
    cars = Counter(row.get("car") for row in entries)
    shared_cars = {row["car"] for row in entries if row.get("shared") and row.get("car")}
    drivers = []
    for i, row in enumerate(entries):
        car = row.get("car", "")
        # Shared drives and replacement cars can repeat both numbers and driver IDs.
        number = int(car) if car.isdecimal() and str(int(car)) == car and cars[car] == 1 else f"entry-{i}"
        result = {key: row.get(key) for key in ("position", "status", "gap", "laps", "duration", "points")}
        result["phases"] = row.get("phases", [])
        if code in ("s", "r") and result["points"] is None:
            result["points"] = 0
        drivers.append({
            "number": number, "car": car, "code": row.get("code") or row["name"][:3].upper(),
            "name": row["name"], "team": row["team"], "grid": row.get("grid"),
            "shared": car in shared_cars or bool(row.get("shared")), "reason": row.get("reason"),
            "best_lap": row.get("best"), "best_lap_number": row.get("best_lap"),
            "stops": row.get("stops", []), "result": result, "laps": [], "stints": [],
            "best_sectors": [None] * 3, "ideal_lap": None, "top_speed": None,
        })
    timing = "OpenF1" if year >= 2023 else "FastF1" if year >= 2018 else (
        "Jolpica" if year >= 1996 and code == "r" else None)
    return {"source": "F1DB", "session_key": f"{year}/{rnd}/{code}", "drivers": drivers,
            "format": event["format"], "timing": timing}


def _seconds(time):
    try:
        minutes, seconds = time.split(":")
        value = int(minutes) * 60 + float(seconds)
        return round(value, 3) if isfinite(value) and value > 0 else None
    except (TypeError, ValueError, AttributeError):
        return None


def _lap(number, seconds, position=None):
    return {"number": number, "time": seconds, "position": position, "sectors": [None] * 3,
            "out_lap": False, "finish_time": None, "speed": None}


async def _jolpica(year, rnd, event):
    # Jolpica paginates individual driver timings, and may split a lap across two pages.
    path = f"{year}/{rnd}"
    result = await jolpica_client._request(path + "/results", {"limit": 100})
    races = result.get("RaceTable", {}).get("Races", [])
    if not races or races[0].get("date") != event["date"]:
        return []
    cars = {r["Driver"]["driverId"]: int(r["number"]) for r in races[0]["Results"]
            if str(r.get("number", "")).isdigit()}
    laps = defaultdict(dict)

    async def page(offset):
        return await jolpica_client._request(path + "/laps", {"limit": 100, "offset": offset}, ttl=2592000)

    first = await page(0)
    total = int(first.get("total", 0))
    if not 0 < total <= 5000:
        return []
    pages = [first, *await asyncio.gather(*(page(i) for i in range(100, total, 100)))]
    for offset, data in enumerate(pages):
        races = data.get("RaceTable", {}).get("Races", [])
        if not races or races[0].get("date") != event["date"] or int(data.get("offset", -1)) != offset * 100:
            return []
        for lap in races[0].get("Laps", []):
            number = int(lap["number"])
            for entry in lap["Timings"]:
                driver = entry["driverId"]
                position = entry.get("position")
                laps[driver][number] = _lap(number, _seconds(entry.get("time")),
                                            int(position) if str(position).isdigit() else None)
    if sum(map(len, laps.values())) != total:
        return []
    return [{"number": cars[d], "laps": list(records.values()), "stints": []}
            for d, records in laps.items() if d in cars]


async def _openf1(year, event, code):
    from_archive = await get_season_sessions(year)
    expected = date.fromisoformat(event["date"])
    for meeting in from_archive["meetings"]:
        race = next((s for s in meeting["sessions"] if s["name"] == "Race"), None)
        if not race or not race.get("date"):
            continue
        race_date = date.fromisoformat(race.get("venue_date") or race["date"][:10])
        if abs((race_date - expected).days) > 1:
            continue
        names = {event["sessions"][code]["name"]}
        if code == "sq":
            names.add("Sprint Shootout")
        session = next((s for s in meeting["sessions"] if s["name"] in names), None)
        if session:
            return (await get_session_analysis(session["key"]))["drivers"]
    return []


def _fastf1(year, rnd, code, event):
    # The library can prompt for an account on an interactive server. Isolate the
    # public archive reader from stdin and bound the lifetime of a stalled download.
    env = {k: v for k, v in os.environ.items() if k not in {"F1_EMAIL", "F1_PASSWORD", "FASTF1_AUTH_METHOD"}}
    worker = Path(__file__).with_name("historical_laps.py")
    result = subprocess.run(
        [sys.executable, str(worker), str(year), str(rnd), code, event["date"]],
        env=env, stdin=subprocess.DEVNULL, capture_output=True, timeout=48, check=True,
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    return json.loads(result.stdout)


async def _load_timing(year, rnd, code, key):
    base = classification(year, rnd, code)
    if not base or not base["timing"]:
        return None
    source = base["timing"]
    event = _season(year)[str(rnd)]
    drivers = []
    try:
        if source == "OpenF1":
            drivers = await _openf1(year, event, code)
        elif source == "FastF1":
            drivers = await asyncio.get_running_loop().run_in_executor(_worker, _fastf1, year, rnd, code, event)
    except Exception:
        log.warning("Timing unavailable for %s", key, exc_info=True)
    if not any(d["laps"] for d in drivers) and code == "r":
        source = "Jolpica"
        try:
            drivers = await _jolpica(year, rnd, event)
        except Exception:
            log.warning("Race laps unavailable for %s", key, exc_info=True)
            return None
    indexed = {d["number"]: d for d in drivers}
    for d in base["drivers"]:
        raw = indexed.get(d["number"])
        if not raw:
            continue
        if raw.get("colour"):
            d["colour"] = raw["colour"]
        limit = d["result"]["laps"] if code in ("s", "r") else None
        d["laps"] = [l for l in raw["laps"] if limit is None or l["number"] <= limit]
        d["stints"] = [{**s, "end": min(limit, s["end"]) if limit is not None else s["end"]}
                       for s in raw["stints"] if limit is None or s["start"] <= limit]
        timed = [l for l in d["laps"] if l["time"] and not l["out_lap"]]
        d["top_speed"] = max((l["speed"] for l in timed if l["speed"]), default=None)
        d["best_sectors"] = [min((l["sectors"][i] for l in timed if l["sectors"][i]), default=None) for i in range(3)]
        if all(d["best_sectors"]):
            d["ideal_lap"] = round(sum(d["best_sectors"]), 3)
        if timed and not d["best_lap"]:
            best = min(timed, key=lambda l: l["time"])
            d.update(best_lap=best["time"], best_lap_number=best["number"])
    if not any(d["laps"] for d in base["drivers"]):
        return None
    base["timing"] = source
    if source == "Jolpica" or any(d["stints"] for d in drivers):
        await cache.set(key, base, ttl=604800)
    return base


async def timing(year, rnd, code):
    key = f"analytics:archive:v2:{year}:{rnd}:{code}"
    cached = await cache.get(key)
    if cached:
        return cached
    if key not in _pending:
        task = asyncio.create_task(_load_timing(year, rnd, code, key))
        _pending[key] = task
        task.add_done_callback(lambda _: _pending.pop(key, None))
    return await asyncio.shield(_pending[key])
