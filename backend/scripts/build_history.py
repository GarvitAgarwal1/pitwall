"""Build the offline session index from F1DB's CC BY 4.0 CSV release.

Run python scripts/build_history.py /path/to/f1db-csv.zip from backend.
Source: https://github.com/f1db/f1db/releases/tag/v2026.23.0
Only the fields used by Pitwall are retained. Units are seconds.
"""

import csv
import hashlib
import io
import json
import sys
from collections import defaultdict
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

SOURCE_HASH = "4507ecb6ccdaba59a65432bcf2645bee9473a5d7ee04e70295c420a57a353780"
TARGET = Path(__file__).resolve().parents[1] / "app" / "data" / "session-history.zip"
SESSIONS = [
    ("fp1", "Practice 1", "free-practice-1-results", "freePractice1Date"),
    ("fp2", "Practice 2", "free-practice-2-results", "freePractice2Date"),
    ("fp3", "Practice 3", "free-practice-3-results", "freePractice3Date"),
    ("fp4", "Practice 4", "free-practice-4-results", "freePractice4Date"),
    ("sq", "Sprint Qualifying", "sprint-qualifying-results", "sprintQualifyingDate"),
    ("q", "Qualifying", "qualifying-results", "qualifyingDate"),
    ("s", "Sprint", "sprint-race-results", "sprintRaceDate"),
    ("r", "Race", "race-results", "date"),
]


def num(value):
    return int(value) if value else None


def seconds(value):
    return int(value) / 1000 if value else None


def compact(**fields):
    return {k: v for k, v in fields.items() if v is not None and v != "" and v != []}


def build(source, target):
    if hashlib.sha256(source.read_bytes()).hexdigest() != SOURCE_HASH:
        raise ValueError("Expected the v2026.23.0 F1DB CSV release")
    archive = ZipFile(source)

    def table(name):
        with archive.open("f1db-" + name + ".csv") as data:
            yield from csv.DictReader(io.TextIOWrapper(data, encoding="utf-8-sig"))

    def index(name):
        return {r["id"]: r for r in table(name)}

    drivers, teams = index("drivers"), index("constructors")
    circuits, countries, gps = index("circuits"), index("countries"), index("grands-prix")
    events = index("races")
    best = {(r["raceId"], r["driverId"], r["driverNumber"]): r for r in table("races-fastest-laps")}
    stops = defaultdict(list)
    for r in table("races-pit-stops"):
        stops[r["raceId"], r["driverId"]].append([num(r["lap"]), seconds(r["timeMillis"])])
    seasons = defaultdict(dict)
    for event in events.values():
        circuit = circuits[event["circuitId"]]
        seasons[event["year"]][event["round"]] = {
            "name": gps[event["grandPrixId"]]["fullName"], "date": event["date"],
            "country": countries[circuit["countryId"]]["name"], "circuit": circuit["fullName"],
            "format": event["qualifyingFormat"], "sessions": {},
        }
    for code, label, name, date_field in SESSIONS:
        for r in table("races-" + name):
            event = events[r["raceId"]]
            meeting = seasons[r["year"]][r["round"]]
            session = meeting["sessions"].setdefault(code, {
                "name": label, "date": event[date_field] or None, "rows": [],
            })
            driver = drivers[r["driverId"]]
            fastest = best.get((r["raceId"], r["driverId"], r["driverNumber"]), {}) if code == "r" else {}
            phases = [seconds(r.get("q" + str(i) + "Millis")) for i in range(1, 4)]
            session["rows"].append(compact(
                id=r["driverId"], code=driver["abbreviation"], name=driver["name"], car=r["driverNumber"],
                team=teams[r["constructorId"]]["name"], position=num(r["positionNumber"]),
                status=r["positionText"] if not r["positionText"].isdigit() else None,
                laps=num(r.get("laps")), grid=num(r.get("gridPositionNumber")),
                gap=seconds(r.get("gapMillis")) if r.get("gapMillis") else r.get("gap"),
                duration=seconds(r.get("timeMillis")), phases=phases if any(phases) else None,
                points=float(r["points"]) if r.get("points") else None,
                best=seconds(fastest.get("timeMillis")), best_lap=num(fastest.get("lap")),
                shared=True if r.get("sharedCar") == "true" else None, reason=r.get("reasonRetired"),
                stops=stops.get((r["raceId"], r["driverId"])) if code == "r" else None,
            ))
    if set(map(int, seasons)) != set(range(1950, 2027)):
        raise ValueError("Incomplete season history")
    with ZipFile(target, "w") as output:
        for year, rounds in seasons.items():
            assert all({"q", "r"} <= event["sessions"].keys() for event in rounds.values())
            for event in rounds.values():
                sessions = event["sessions"]
                if "s" in sessions:
                    order = ("fp1", "q", "fp2", "s", "r") if int(year) <= 2022 else (
                        ("fp1", "q", "sq", "s", "r") if year == "2023" else ("fp1", "sq", "s", "q", "r"))
                    event["sessions"] = {k: sessions[k] for k in dict.fromkeys([*order, *sessions]) if k in sessions}
            output.writestr(ZipInfo(year + ".json"), json.dumps(rounds, ensure_ascii=False, separators=(",", ":")),
                            compress_type=ZIP_DEFLATED, compresslevel=9)
    print(f"{len(seasons)} seasons, {len(events)} events, {target.stat().st_size:,} bytes")


if __name__ == "__main__":
    build(Path(sys.argv[1]), TARGET)
