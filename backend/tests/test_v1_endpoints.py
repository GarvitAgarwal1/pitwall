"""Comprehensive API v1 Tests: 1950–2027 Data Layer, Analytics Hub, Replay Engine & Teams."""

import os
import sys
from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.main import app
from app.services.session_analysis import openf1_client


def test_v1_system_health_and_ready():
    with TestClient(app) as client:
        h = client.get("/api/v1/health")
        assert h.status_code == 200
        assert h.json()["current_season"] == 2026
        assert h.json()["upcoming_season"] == 2027

        r = client.get("/api/v1/ready")
        assert r.status_code == 200
        assert r.json()["database_ok"] is True


def test_v1_calendar_2027_and_ics():
    with TestClient(app) as client:
        cal = client.get("/api/v1/calendar/2027")
        assert cal.status_code == 200
        payload = cal.json()
        assert payload["total_rounds"] == 24
        assert payload["pre_season_testing"]["start_date"] == "2027-02-24"
        testing = payload["pre_season_testing"]["sessions"]
        assert [s["local_date"] for s in testing] == [f"2027-02-{day}" for day in range(24, 28)]
        assert all(s["status"] == "tbc" and s["start_utc"] is None and s["end_utc"] is None for s in testing)
        meta = client.get("/api/v1/calendar/meta").json()
        assert meta["testing_start_utc"] is None
        assert meta["testing_start_date"] == testing[0]["local_date"]
        assert meta["round1_start_utc"] == "2027-03-14T15:00:00Z"
        sprint_rounds = [r for r in payload["races"] if r.get("is_sprint")]
        assert len(sprint_rounds) == 10
        for race in payload["races"]:
            assert len(race.get("sessions", [])) == 5
            session_ids = {s["id"] for s in race["sessions"]}
            assert {"fp1", "qualifying", "race"}.issubset(session_ids)
        circuit_ids = {r["circuit_id"] for r in payload["races"]}
        assert {"portimao", "madring", "istanbul"}.issubset(circuit_ids)
        expected_practice = {
            "shanghai": ("2027-04-16T05:30:00Z", "2027-04-16T09:00:00Z"),
            "baku": ("2027-09-24T08:30:00Z", "2027-09-24T12:00:00Z"),
            "rodriguez": ("2027-10-29T17:30:00Z", "2027-10-29T21:00:00Z"),
        }
        for race in payload["races"]:
            if race["circuit_id"] in expected_practice:
                starts = {s["id"]: s["start_utc"] for s in race["sessions"]}
                assert (starts["fp1"], starts["fp2"]) == expected_practice[race["circuit_id"]]

        ics = client.get("/api/v1/calendar/2027/ics")
        assert ics.status_code == 200
        assert "BEGIN:VCALENDAR" in ics.text
        assert "2027 Pre-Season" in ics.text
        assert "DTSTART;VALUE=DATE:20270224" in ics.text
        assert "DTEND;VALUE=DATE:20270228" in ics.text
        assert "DTSTART:20270224T" not in ics.text
        assert ics.text.count("BEGIN:VEVENT") == 124
        assert "UID:pitwall-2027-round-1-sq@pitwall.app" in ics.text
        assert "DTSTART:20271121T040000Z" in ics.text


def test_circuit_grid_matches_calendar_without_remote_lookup(monkeypatch):
    from app.routers import circuits
    from app.repositories.season_data_repo import load_season_2027

    remote = AsyncMock()
    monkeypatch.setattr(circuits.jolpica_client, "get_race_schedule", remote)
    monkeypatch.setattr(circuits.jolpica_client, "get_all_circuits", remote)
    monkeypatch.setattr(circuits, "_resolve_target_season", lambda: 2027)
    expected = {r["circuit_id"]: r["round"] for r in load_season_2027()["races"]}
    assert expected["silverstone"] == 10 and expected["red_bull_ring"] == 11
    with TestClient(app) as client:
        rows = client.get("/api/v1/circuits?season=2027").json()["circuits"]
    assert {r["circuit_id"]: r["round_current"] for r in rows} == expected
    remote.assert_not_awaited()


def test_v1_teams_2027_11_teams_22_drivers():
    with TestClient(app) as client:
        res = client.get("/api/v1/teams")
        assert res.status_code == 200
        data = res.json()
        assert data["count"] == 11
        driver_count = sum(len(t["drivers"]) for t in data["teams"])
        assert driver_count == 22
        team_ids = {t["constructor_id"] for t in data["teams"]}
        assert {"audi", "cadillac", "mercedes", "ferrari"}.issubset(team_ids)
        teams = {team["constructor_id"]: team for team in data["teams"]}
        assert teams["ferrari"]["team_principal"] == "Frédéric Vasseur"
        assert teams["ferrari"]["leadership_status"] == "appointment_pending"
        assert teams["audi"]["head_of_f1"] == "Mattia Binotto"
        assert teams["audi"]["racing_director"] == "Allan McNish"
        assert teams["audi"]["team_principal"] is None
        assert teams["alpine"]["full_name"] == "Gucci Racing Alpine Formula One Team"

        merc = client.get("/api/v1/teams/mercedes/career")
        assert merc.status_code == 200
        mdata = merc.json()
        assert mdata["constructor_id"] == "mercedes"
        assert mdata["career_stats"]["wcc_titles"] == 9
        assert len(mdata["wcc_years"]) == 9
        assert len(mdata["wdc_champions"]) == 10
        assert len(mdata["photos"]) >= 3


def test_v1_standings_era_boundaries():
    with TestClient(app) as client:
        pre_wcc = client.get("/api/v1/standings/constructors/1955")
        assert pre_wcc.status_code == 200
        assert pre_wcc.json()["standings"] == []

        era_meta = client.get("/api/v1/standings/era-check/1955")
        assert era_meta.status_code == 200
        assert era_meta.json()["wcc_available"] is False
        assert era_meta.json()["telemetry_available"] is False


def test_v1_analytics_endpoints():
    with TestClient(app) as client:
        # Pre-2023 graceful telemetry boundary
        old_pace = client.get("/api/v1/analytics/pace/2018/1")
        assert old_pace.status_code == 200
        assert old_pace.json()["telemetry_available"] is False
        assert "2023" in old_pace.json()["era_notice"]

        # Modern 2026 pace & degradation
        pace = client.get("/api/v1/analytics/pace/2026/23")
        assert pace.status_code == 200
        assert pace.json()["telemetry_available"] is True
        assert len(pace.json()["lap_distributions"]) > 0

        # Telemetry compare & track dominance
        tel = client.get("/api/v1/analytics/telemetry-compare?season=2026&round=23&d1=12&d2=3")
        assert tel.status_code == 200
        assert len(tel.json()["mini_sectors"]) == 12

        # H2H
        h2h = client.get("/api/v1/analytics/h2h?season=2026&d1=antonelli&d2=russell")
        assert h2h.status_code == 200
        assert h2h.json()["driver1"]["code"] in ("ANT", "RUS")

        # Season explorer
        exp = client.get("/api/v1/analytics/season-explorer/2026")
        assert exp.status_code == 200
        assert len(exp.json()["championship_progression"]) > 0


def test_v1_replay_engine():
    with TestClient(app) as client:
        sess = client.get("/api/v1/replay/sessions")
        assert sess.status_code == 200
        assert sess.json()["count"] >= 4

        frame = client.get("/api/v1/replay/202623/frame?lap=15")
        assert frame.status_code == 200
        payload = frame.json()
        assert len(payload["drivers"]) == 22
        assert len(payload["track_positions"]) == 22
        assert len(payload["team_radio"]) > 0


def test_v1_session_analysis_uses_recorded_data_and_keeps_missing_values(monkeypatch):
    session = {
        "session_key": 111, "meeting_key": 10, "session_name": "Race", "session_type": "Race",
        "date_start": "2024-06-09T18:00:00Z", "date_end": "2024-06-09T20:00:00Z",
    }
    cancelled = {**session, "session_key": 112, "is_cancelled": True}
    sessions = AsyncMock(return_value=[cancelled, session])
    monkeypatch.setattr(openf1_client, "get_session_result", AsyncMock(return_value=[]))
    monkeypatch.setattr(openf1_client, "get_sessions", sessions)
    monkeypatch.setattr(openf1_client, "get_meetings", AsyncMock(return_value=[
        {"meeting_key": 10, "meeting_name": "Canadian Grand Prix"},
    ]))
    monkeypatch.setattr(openf1_client, "get_drivers", AsyncMock(return_value=[
        {"driver_number": 1, "name_acronym": "VER", "full_name": "Max Verstappen"},
    ]))
    laps = AsyncMock(return_value=[
        {"driver_number": 1, "lap_number": 1, "date_start": "2024-06-09T18:00:00Z", "lap_duration": 92,
         "duration_sector_1": 29, "duration_sector_2": 31, "duration_sector_3": 31, "st_speed": 302},
        {"driver_number": 1, "lap_number": 2, "lap_duration": 93,
         "duration_sector_1": 30, "duration_sector_2": 30, "duration_sector_3": 32, "st_speed": 309},
        {"driver_number": 1, "lap_number": 3, "lap_duration": 89,
         "duration_sector_1": 27, "is_pit_out_lap": True},
        {"driver_number": 1, "lap_number": 4},
        {"driver_number": 99, "lap_number": 1, "lap_duration": 95, "duration_sector_1": 29},
    ])
    monkeypatch.setattr(openf1_client, "get_laps", laps)
    monkeypatch.setattr(openf1_client, "get_stints", AsyncMock(return_value=[
        {"driver_number": 1, "lap_start": 1, "lap_end": 3, "compound": "MEDIUM"},
    ]))
    monkeypatch.setattr(openf1_client, "get_positions", AsyncMock(return_value=[
        {"driver_number": 1, "date": "2024-06-09T18:00:50Z", "position": 2},
        {"driver_number": 1, "date": "2024-06-09T18:01:33Z", "position": 1},
    ]))

    with TestClient(app) as client:
        old = client.get("/api/v1/analytics/sessions/2022").json()
        assert old["source"] == "F1DB" and len(old["meetings"]) == 22
        sessions.assert_not_called()
        meetings = client.get("/api/v1/analytics/sessions/2024").json()["meetings"]
        assert [entry["key"] for entry in meetings[0]["sessions"]] == [111]
        response = client.get("/api/v1/analytics/session/111")
        assert response.status_code == 200
        payload = response.json()
        assert payload["source"] == "OpenF1"
        driver, unknown = payload["drivers"]
        assert driver["code"] == "VER" and driver["best_lap"] == 92
        assert driver["best_sectors"] == [29, 30, 31] and driver["ideal_lap"] == 90
        assert driver["top_speed"] == 309 and driver["stints"][0]["compound"] == "MEDIUM"
        assert driver["laps"][0]["position"] == 2
        assert driver["laps"][0]["finish_time"] == 1717956092.0
        assert driver["laps"][3]["time"] is None
        assert driver["laps"][3]["finish_time"] is None
        assert unknown["name"] == "Car 99" and unknown["ideal_lap"] is None
        assert client.get("/api/v1/analytics/session/112").json()["drivers"] == []
        laps.assert_awaited_once_with(session_key=111)

        laps.return_value = []
        assert client.get("/api/v1/analytics/session/111").json()["drivers"] == []


def test_v1_all_eleven_team_career_pages():
    expected_teams = [
        "mercedes",
        "ferrari",
        "red_bull",
        "mclaren",
        "aston_martin",
        "alpine",
        "williams",
        "rb",
        "haas",
        "audi",
        "cadillac",
    ]
    with TestClient(app) as client:
        for team_id in expected_teams:
            res = client.get(f"/api/v1/teams/{team_id}/career")
            assert res.status_code == 200, f"Missing career profile for {team_id}"
            payload = res.json()
            assert payload["constructor_id"] == team_id
            assert len(payload.get("drivers", [])) == 2
            assert len(payload.get("milestones", [])) > 0


def test_v1_analytics_teammate_h2h_and_standings_progression(monkeypatch):
    sample_races = [
        {
            "season": "2026",
            "round": "1",
            "raceName": "Australian Grand Prix",
            "date": "2026-03-08",
            "Results": [
                {
                    "number": "12",
                    "position": "1",
                    "grid": "2",
                    "points": "25",
                    "status": "Finished",
                    "Driver": {"driverId": "antonelli", "code": "ANT", "givenName": "Kimi", "familyName": "Antonelli"},
                    "Constructor": {"constructorId": "mercedes", "name": "Mercedes"},
                    "FastestLap": {"rank": "1"},
                },
                {
                    "number": "63",
                    "position": "2",
                    "grid": "1",
                    "points": "18",
                    "status": "Finished",
                    "Driver": {"driverId": "russell", "code": "RUS", "givenName": "George", "familyName": "Russell"},
                    "Constructor": {"constructorId": "mercedes", "name": "Mercedes"},
                },
            ],
        },
        {
            "season": "2026",
            "round": "2",
            "raceName": "Chinese Grand Prix",
            "date": "2026-03-15",
            "Results": [
                {
                    "number": "63",
                    "position": "1",
                    "grid": "1",
                    "points": "25",
                    "status": "Finished",
                    "Driver": {"driverId": "russell", "code": "RUS", "givenName": "George", "familyName": "Russell"},
                    "Constructor": {"constructorId": "mercedes", "name": "Mercedes"},
                    "FastestLap": {"rank": "1"},
                },
                {
                    "number": "12",
                    "position": "3",
                    "grid": "0",
                    "points": "15",
                    "status": "Finished",
                    "Driver": {"driverId": "antonelli", "code": "ANT", "givenName": "Kimi", "familyName": "Antonelli"},
                    "Constructor": {"constructorId": "mercedes", "name": "Mercedes"},
                },
            ],
        },
    ]
    sample_quali = [
        {
            "season": "2026",
            "round": "1",
            "QualifyingResults": [
                {"position": "1", "Driver": {"driverId": "russell", "code": "RUS"}, "Constructor": {"constructorId": "mercedes"}},
                {"position": "2", "Driver": {"driverId": "antonelli", "code": "ANT"}, "Constructor": {"constructorId": "mercedes"}},
            ],
        },
        {
            "season": "2026",
            "round": "2",
            "QualifyingResults": [
                {"position": "1", "Driver": {"driverId": "antonelli", "code": "ANT"}, "Constructor": {"constructorId": "mercedes"}},
                {"position": "2", "Driver": {"driverId": "russell", "code": "RUS"}, "Constructor": {"constructorId": "mercedes"}},
            ],
        },
    ]

    sample_sprints = [
        {
            "season": "2026",
            "round": "2",
            "SprintResults": [
                {"points": "8", "Driver": {"driverId": "antonelli", "code": "ANT"}, "Constructor": {"constructorId": "mercedes", "name": "Mercedes"}},
                {"points": "7", "Driver": {"driverId": "russell", "code": "RUS"}, "Constructor": {"constructorId": "mercedes", "name": "Mercedes"}},
            ],
        }
    ]

    from app.repositories.race_repo import race_repo
    from app.repositories.standings_repo import standings_repo

    monkeypatch.setattr(race_repo, "get_season_results", AsyncMock(return_value=sample_races))
    monkeypatch.setattr(race_repo, "get_season_qualifying", AsyncMock(return_value=sample_quali))
    monkeypatch.setattr(race_repo, "get_season_sprints", AsyncMock(return_value=sample_sprints))
    monkeypatch.setattr(race_repo, "get_schedule", AsyncMock(return_value=[{"round": 1}, {"round": 2}]))
    simulated_standings = [
        {
            "driver_id": driver_id, "driver_code": code, "given_name": given, "family_name": family,
            "points": points, "wins": 1, "constructor_id": "mercedes", "constructor_name": "Mercedes",
        }
        for driver_id, code, given, family, points in (
            ("antonelli", "ANT", "Kimi", "Antonelli", 48),
            ("russell", "RUS", "George", "Russell", 50),
        )
    ]
    monkeypatch.setattr(standings_repo, "get_driver_standings", AsyncMock(return_value=(2, simulated_standings, None)))

    with TestClient(app) as client:
        for alias in ("ANT", "antonelli"):
            duplicate = client.get(f"/api/v1/analytics/h2h?season=2026&d1=antonelli&d2={alias}")
            assert duplicate.status_code == 422
        h2h = client.get("/api/v1/analytics/h2h?season=2026&d1=antonelli&d2=russell")
        assert h2h.status_code == 200
        h_json = h2h.json()
        assert h_json["qualifying_h2h"] == {"antonelli": 1, "russell": 1}
        assert h_json["race_h2h"] == {"antonelli": 1, "russell": 1}
        assert len(h_json["round_by_round"]) == 2
        assert h_json["driver1"]["points"] == 48.0
        assert h_json["driver2"]["points"] == 50.0
        assert h_json["driver1"]["fastest_laps"] == 1
        assert h_json["driver1"]["poles"] == 1
        assert h_json["driver1"]["avg_grid"] == 2.0
        assert h_json["driver1"]["avg_positions_gained"] == 1.0
        assert h_json["round_by_round"][1]["d1_grid"] is None

        team_h2h = client.get("/api/v1/analytics/teammate-h2h?season=2026")
        assert team_h2h.status_code == 200
        t_json = team_h2h.json()
        assert len(t_json["matchups"]) >= 1
        merc = t_json["matchups"][0]
        assert merc["constructor_id"] == "mercedes"
        assert merc["qualifying_h2h"]["shared_rounds"] == 2
        assert merc["race_h2h"]["shared_rounds"] == 2

        exp = client.get("/api/v1/analytics/season-explorer/2026")
        assert exp.status_code == 200
        e_json = exp.json()
        assert len(e_json["championship_progression"]) == 2
        assert e_json["championship_progression"][1]["ANT"] == 48.0
        assert len(e_json["constructor_progression"]) == 2
        assert e_json["constructor_progression"][1]["Mercedes"] == 98.0


def test_v1_driver_comparison_uses_recorded_session_classifications(monkeypatch):
    from app.clients.jolpica import jolpica_client
    from app.services.analytics_service import analytics_service

    antonelli = {"driverId": "antonelli", "givenName": "Kimi", "familyName": "Antonelli", "code": "ANT"}
    perez = {"driverId": "perez", "givenName": "Sergio", "familyName": "Pérez", "code": "PER"}

    def race_row(driver, position, marker, status, laps, points="0"):
        return {
            "position": str(position), "positionText": marker, "status": status, "laps": str(laps),
            "points": points, "grid": str(position), "Driver": driver,
        }

    races = [
        {"round": 1, "Results": [
            race_row(antonelli, 17, "R", "Engine", 15), race_row(perez, 18, "R", "Collision", 3),
        ]},
        {"round": 2, "Results": [
            race_row(antonelli, 20, "DNS", "Did not start", 0), race_row(perez, 21, "DNS", "Did not start", 0),
        ]},
        {"round": 3, "Results": [
            race_row(antonelli, 3, "3", "+1 Lap", 60, "15"), race_row(perez, 4, "D", "Disqualified", 61),
        ]},
        {"round": 4, "_partial_results": True, "Results": [
            race_row(antonelli, 1, "1", "Finished", 61, "25"),
        ]},
        {"round": 6, "Results": [race_row(antonelli, 2, "2", "Finished", 61, "18")]},
    ]
    quali = [{"round": 1, "QualifyingResults": [
        {"position": "2", "Q1": "1:31.312", "Driver": antonelli},
        {"position": "22", "Q1": "", "Driver": perez},
    ]}]
    standings = [{"driver_id": "antonelli", "points": 61, "wins": 1}]
    bundle = {
        "races": races, "quali": quali, "sprints": [], "std_drivers": standings,
        "schedule": [{"round": number} for number in range(1, 7)], "standings_round": 6,
    }
    monkeypatch.setattr(analytics_service, "_get_season_h2h_inputs", AsyncMock(return_value=bundle))
    monkeypatch.setattr(jolpica_client, "get_driver_season_results", AsyncMock(return_value=None))

    with TestClient(app) as client:
        response = client.get("/api/v1/analytics/h2h?season=2026&d1=antonelli&d2=P%C3%A9rez")
        assert response.status_code == 200
        payload = response.json()
        rounds = payload["round_by_round"]
        assert [round_result["race_winner"] for round_result in rounds] == [None, None, "d1", None, None, None]
        assert [round_result["d2_race_state"] for round_result in rounds] == ["dnf", "dns", "dsq", "no_data", "no_data", "no_entry"]
        assert rounds[0]["d1_finish"] is None and rounds[0]["d2_quali_state"] == "no_time"
        assert (rounds[0]["d1_quali"], rounds[0]["quali_winner"]) == (2, None)
        assert rounds[2]["d1_quali"] is None and rounds[2]["d1_grid"] == 3
        assert rounds[3]["d2_points"] is None and rounds[3]["d2_cumulative"] is None
        assert rounds[5]["d2_points"] == 0 and rounds[5]["d2_cumulative"] is None
        assert payload["race_h2h"] == {"antonelli": 1, "Pérez": 0}
        assert payload["driver1"]["points"] == 61
        assert payload["driver1"]["gross_points"] is None and payload["driver2"]["starts"] is None
        assert payload["coverage_note"]


def test_v1_driver_comparison_recovers_results_from_a_partial_page(monkeypatch):
    from app.clients.jolpica import jolpica_client
    from app.services.analytics_service import analytics_service

    def result(driver, position):
        return {"Driver": {"driverId": driver}, "position": str(position), "grid": str(position),
                "status": "Finished", "points": "0"}

    first = result("a", 8)
    second = result("b", 12)
    bundle = {
        "races": [
            {"round": 1, "Results": [first, second]},
            {"round": 2, "Results": [first], "_partial_results": True},
        ],
        "quali": [], "sprints": [], "std_drivers": [],
        "schedule": [{"round": 1}, {"round": 2}], "standings_round": 2,
    }
    fetch_missing = AsyncMock(return_value=[{"round": 1, "Results": [second]}, {"round": 2, "Results": [second]}])
    monkeypatch.setattr(analytics_service, "_get_season_h2h_inputs", AsyncMock(return_value=bundle))
    monkeypatch.setattr(jolpica_client, "get_driver_season_results", fetch_missing)

    with TestClient(app) as client:
        response = client.get("/api/v1/analytics/h2h?season=1993&d1=a&d2=b")
        assert response.status_code == 200
        payload = response.json()
        fetch_missing.assert_awaited_once_with("1993", "b", "results", "Results")
        assert payload["round_by_round"][1]["d2_finish"] == 12
        assert payload["round_by_round"][1]["race_winner"] == "d1"
        assert payload["race_h2h"] == {"a": 2, "b": 0}
        assert payload["coverage_note"] is None


def test_v1_season_podium_counts_include_shared_finishes(monkeypatch):
    from app.clients.jolpica import jolpica_client
    from app.core.cache import cache
    from app.repositories.race_repo import race_repo

    schedule = [{"round": 1}, {"round": 2}]
    finishers = {
        1: [["fangio", "musso"], ["moss"]],
        2: [["behra"], ["fangio"]],
        3: [["menditeguy"], ["behra"]],
    }
    ferrari = {"fangio", "musso", "behra"}

    async def get_position_results(season, position):
        return [
            {
                "round": round_number,
                "Results": [
                    {
                        "Driver": {"driverId": driver},
                        "Constructor": {"constructorId": "ferrari" if driver in ferrari else "maserati"},
                    }
                    for driver in drivers
                ],
            }
            for round_number, drivers in enumerate(finishers[position], start=1)
        ]

    monkeypatch.setattr(cache, "get", AsyncMock(return_value=None))
    monkeypatch.setattr(cache, "set", AsyncMock())
    monkeypatch.setattr(race_repo, "get_schedule", AsyncMock(return_value=schedule))
    monkeypatch.setattr(jolpica_client, "get_season_position_results", get_position_results)

    with TestClient(app) as client:
        response = client.get("/api/v1/races/1956/podiums")
        assert response.status_code == 200
        payload = response.json()
        assert payload["driver_podium_counts"] == {
            "fangio": 2,
            "musso": 1,
            "behra": 2,
            "menditeguy": 1,
            "moss": 1,
        }
        assert [entry["position"] for entry in payload["races"][0]["podium"]] == [1, 1, 2, 3]
        assert payload["constructor_podium_counts"] is None

        constructors = client.get("/api/v1/races/1958/podiums")
        assert constructors.status_code == 200
        assert constructors.json()["constructor_podium_counts"] == {"ferrari": 4, "maserati": 2}


def test_v1_data_outage_keeps_season_identity_and_never_invents_results(monkeypatch):
    from app.clients.jolpica import jolpica_client
    from app.clients.rss import rss_client
    from app.repositories.race_repo import race_repo
    from app.repositories.standings_repo import standings_repo

    for method in ("get_driver_standings", "get_constructor_standings"):
        monkeypatch.setattr(jolpica_client, method, AsyncMock(return_value={}))
    for method in ("get_race_schedule", "get_season_position_results"):
        monkeypatch.setattr(jolpica_client, method, AsyncMock(return_value=[]))
    monkeypatch.setattr(jolpica_client, "get_circuit_history", AsyncMock(return_value={}))
    monkeypatch.setattr(rss_client, "get_news", AsyncMock(return_value=[]))
    monkeypatch.setattr(standings_repo, "_get_db_snapshot", AsyncMock(return_value=None))
    for method in ("get_season_results", "get_season_qualifying", "get_season_sprints"):
        monkeypatch.setattr(race_repo, method, AsyncMock(return_value=[]))

    with TestClient(app) as client:
        for kind in ("drivers", "constructors"):
            history = client.get(f"/api/v1/standings/{kind}/1988").json()
            assert history["season"] == "1988" and history["standings"] == []
            assert "unavailable for 1988" in history["notice"]
        assert client.get("/api/v1/calendar/1988").json()["races"] == []
        history = client.get("/api/v1/circuits/monaco/history").json()
        assert history["past_winners"] and history["past_pole_sitters"] == []
        before_racing = client.get("/api/v1/races/2027/podiums").json()
        assert before_racing["races"] and all(not r["podium"] for r in before_racing["races"])
        incomplete_podiums = client.get("/api/v1/races/2026/podiums").json()
        assert incomplete_podiums["driver_podium_counts"] is None
        assert incomplete_podiums["constructor_podium_counts"] is None
        podium = incomplete_podiums["races"][0]["podium"]
        assert [r["driver_code"] for r in podium] == ["RUS"]
        assert podium[0]["time"] is None
        pair = client.get("/api/v1/analytics/h2h?season=2026&d1=antonelli&d2=russell").json()
        assert pair["data_source"] == "snapshot" and pair["round_by_round"] == []
        assert pair["driver1"]["points"] == 442 and pair["driver2"]["points"] == 294
        assert pair["driver1"]["starts"] is None and pair["driver1"]["round_points"] == []
        news = client.get("/api/v1/news").json()
        assert news["status"] == "unavailable" and news["articles"] == []
        assert news["refreshed_at"] is None
