"""Comprehensive API v1 Tests: 1950–2027 Data Layer, Analytics Hub, Replay Engine & Teams."""

import os
import sys
from fastapi.testclient import TestClient

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.main import app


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
        sprint_rounds = [r for r in payload["races"] if r.get("is_sprint")]
        assert len(sprint_rounds) == 10
        for race in payload["races"]:
            assert len(race.get("sessions", [])) == 5
            session_ids = {s["id"] for s in race["sessions"]}
            assert {"fp1", "qualifying", "race"}.issubset(session_ids)
        circuit_ids = {r["circuit_id"] for r in payload["races"]}
        assert {"portimao", "madring", "istanbul"}.issubset(circuit_ids)

        ics = client.get("/api/v1/calendar/2027/ics")
        assert ics.status_code == 200
        assert "BEGIN:VCALENDAR" in ics.text
        assert "2027 Pre-Season" in ics.text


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
