"""Offline regression checks for the session archive and timing adapters."""
import pytest

from app.services import session_history as history


def test_every_archived_round_resolves_and_has_a_race_and_qualifying():
    rounds = 0
    for year in range(1950, 2027):
        meetings = history.catalog(year)["meetings"]
        assert meetings
        rounds += len(meetings)
        for meeting in meetings:
            sessions = meeting["sessions"]
            assert {"Race", "Qualifying"} <= {session["name"] for session in sessions}
            for session in sessions:
                code = session["key"].split("/")[-1]
                data = history.classification(year, meeting["key"], code)
                assert data["session_key"] == session["key"]
                drivers = data["drivers"]
                assert drivers and len({d["number"] for d in drivers}) == len(drivers)
                if code in ("q", "r"):
                    assert drivers[0]["result"]["position"] == 1
    assert rounds == 1172


def test_old_qualifying_and_shared_win_keep_original_format_and_points():
    quali = history.classification(1950, 1, "q")
    lead = quali["drivers"][0]
    assert lead["code"] == "FAR" and lead["result"]["duration"] == 110.8
    assert not lead["result"]["phases"] and quali["timing"] is None
    assert history.classification(1950, 1, "s") is None
    race = history.classification(1951, 4, "r")["drivers"]
    assert [(d["code"], d["result"]["points"]) for d in race[:2]] == [("FAG", 4), ("FAN", 5)]
    assert all(d["shared"] and d["result"]["position"] == 1 for d in race[:2])


def test_archive_distinguishes_sprint_points_and_timing_coverage():
    sprint = history.classification(2021, 10, "s")
    assert sprint["drivers"][0]["result"]["points"] == 3
    assert sprint["drivers"][3]["result"]["points"] == 0
    assert history.classification(2008, 18, "r")["timing"] == "Jolpica"
    assert history.classification(2008, 18, "q")["timing"] is None
    assert history.classification(2022, 22, "fp2")["timing"] == "FastF1"
    assert history.classification(2026, 23, "q")["timing"] == "OpenF1"


@pytest.mark.asyncio
async def test_laps_crossing_a_page_boundary_must_be_complete(monkeypatch):
    event = {"date": "2008-11-02"}
    complete = True

    async def request(path, params, **kwargs):
        if path.endswith("/results"):
            entries = [{"number": str(i), "Driver": {"driverId": str(i)}} for i in (1, 2)]
            return {"RaceTable": {"Races": [{**event, "Results": entries}]}}
        offset = params["offset"]
        laps = []
        for i in range(offset, min(offset + 100, 101 if complete else 100)):
            number = (i + 1) // 2 + 1
            if not laps or laps[-1]["number"] != number:
                laps.append({"number": number, "Timings": []})
            laps[-1]["Timings"].append({"driverId": str(i % 2 + 1), "time": "1:18.234", "position": "1"})
        return {"total": "101", "offset": str(offset), "RaceTable": {"Races": [{**event, "Laps": laps}]}}

    monkeypatch.setattr(history.jolpica_client, "_request", request)
    drivers = await history._jolpica(2008, 18, event)
    assert [len(d["laps"]) for d in drivers] == [51, 50]
    assert all(d["laps"][-1]["number"] == 51 and d["laps"][-1]["time"] == 78.234 for d in drivers)
    complete = False
    assert await history._jolpica(2008, 18, event) == []
