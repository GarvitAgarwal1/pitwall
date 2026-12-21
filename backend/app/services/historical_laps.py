"""Non-interactive FastF1 timing reader for the historical session API."""
import json
import sys
from contextlib import redirect_stdout
from datetime import date


def _lap(number, seconds, position=None):
    return {"number": number, "time": seconds, "position": position}


def read(year, rnd, code, event):
    import fastf1
    import pandas as pd

    session = fastf1.get_session(year, rnd, code.upper())
    if abs((session.event["EventDate"].date() - date.fromisoformat(event["date"])).days) > 1:
        return []
    session.load(telemetry=False, weather=False, messages=False)
    drivers = []
    for car, records in session.laps.groupby("DriverNumber"):
        if not str(car).isdigit():
            continue
        laps, stints = [], {}
        for row in records.itertuples():
            if pd.isna(row.LapNumber) or row.FastF1Generated:
                continue
            number = int(row.LapNumber)
            def seconds(value):
                return round(value.total_seconds(), 3) if pd.notna(value) and value.total_seconds() > 0 else None
            lap = _lap(number, seconds(row.LapTime), int(row.Position) if pd.notna(row.Position) else None)
            lap.update(sectors=[seconds(row.Sector1Time), seconds(row.Sector2Time), seconds(row.Sector3Time)],
                       out_lap=pd.notna(row.PitOutTime), finish_time=seconds(row.Time),
                       speed=float(row.SpeedST) if pd.notna(row.SpeedST) and row.SpeedST > 0 else None)
            laps.append(lap)
            if pd.notna(row.Stint) and pd.notna(row.Compound) and row.Compound:
                stint = stints.setdefault(row.Stint, {"start": number, "compound": row.Compound})
                stint["end"] = number
        drivers.append({"number": int(car), "laps": laps, "stints": list(stints.values())})
    return drivers


if __name__ == "__main__":
    with redirect_stdout(sys.stderr):
        rows = read(int(sys.argv[1]), int(sys.argv[2]), sys.argv[3], {"date": sys.argv[4]})
    print(json.dumps(rows, allow_nan=False))
