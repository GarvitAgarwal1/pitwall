from unittest.mock import AsyncMock

import pytest

from app.services.session_analysis import (
    _classification, _grid_for_race, _venue_date, get_session_analysis, openf1_client,
)


def test_qualifying_keeps_missing_phases_and_excludes_disqualified_positions():
    row = _classification({"duration": [80.123, None, 0], "position": 4, "dsq": True, "gap_to_leader": [1, 2, 3]})
    assert row["phases"] == [80.123, None, None]
    assert row["position"] is None and row["status"] == "DSQ"
    assert row["duration"] is None and row["gap"] is None
    assert _classification({"gap_to_leader": "+1 LAP"})["gap"] == "+1 LAP"


def test_date_uses_venue_offset_regardless_of_api_timestamp_zone():
    row = {"date_start": "2026-11-22T09:30:00+05:30", "gmt_offset": "-08:00:00"}
    assert _venue_date(row) == "2026-11-21"
    assert _venue_date({"date_start": "2026-01-31T22:00:00Z", "gmt_offset": "05:30:00"}) == "2026-02-01"


@pytest.mark.asyncio
async def test_sprint_and_race_grids_do_not_mix(monkeypatch):
    session = {"meeting_key": 77, "year": 2024, "session_key": 400, "session_name": "Sprint"}
    monkeypatch.setattr(openf1_client, "get_sessions", AsyncMock(return_value=[
        {**session, "session_key": 101, "session_name": "Sprint Shootout"},
        {**session, "session_key": 102, "session_name": "Qualifying"},
    ]))
    monkeypatch.setattr(openf1_client, "get_starting_grid", AsyncMock(return_value=[
        {"session_key": 101, "driver_number": 4, "position": 6},
        {"session_key": 102, "driver_number": 4, "position": 1},
    ]))
    assert await _grid_for_race(session) == {4: 6}
    assert await _grid_for_race({**session, "session_name": "Race"}) == {4: 1}


@pytest.mark.asyncio
async def test_classification_keeps_non_starters_and_bounds_laps(monkeypatch):
    session = {"session_key": 42, "session_name": "Race", "date_end": "2024-05-01T10:00:00Z"}
    feeds = {
        "get_sessions": [session],
        "get_session_result": [
            {"driver_number": 1, "position": 2, "number_of_laps": 1, "points": 18},
            {"driver_number": 2, "position": 1, "number_of_laps": 1, "points": 25},
            {"driver_number": 3, "dns": True, "number_of_laps": 0},
            {"driver_number": 4, "dnf": True, "number_of_laps": 0},
        ],
        "get_drivers": [{"driver_number": 3, "name_acronym": "DNS"}],
        "get_laps": [
            {"driver_number": 1, "lap_number": 1, "lap_duration": 81, "date_start": "2024-05-01T09:00:00Z"},
            {"driver_number": 1, "lap_number": 2, "lap_duration": None},
            {"driver_number": 2, "lap_number": 1, "lap_duration": 82},
            {"driver_number": 4, "lap_number": 1, "lap_duration": None},
        ],
        "get_positions": [{"driver_number": 1, "date": "2024-05-01T09:00:50Z", "position": 1}],
        "get_stints": [{"driver_number": n, "lap_start": 1, "lap_end": 2, "compound": "SOFT"} for n in (1, 4)],
    }
    for name, rows in feeds.items():
        monkeypatch.setattr(openf1_client, name, AsyncMock(return_value=rows))
    data = await get_session_analysis(42)
    first, second, dns, dnf = data["drivers"]
    assert first["number"] == 2 and first["result"]["points"] == 25
    assert second["last_position"] == 1 and second["result"]["position"] == 2
    assert len(second["laps"]) == second["stints"][0]["end"] == 1
    assert dns["result"]["status"] == "DNS" and dns["laps"] == []
    assert dnf["result"]["status"] == "DNF" and dnf["stints"] == []
    assert data["missing"] == ["starting grid"]
