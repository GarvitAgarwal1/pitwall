import json
from pathlib import Path
from xml.etree import ElementTree

from app.api.v1.endpoints.standings import _season_board
from app.repositories.standings_repo import StandingsRepository, _snapshot_rows
from app.routers.circuits import _load_circuits_catalog


def test_unranked_and_tied_drivers():
    rows = json.loads(_season_board(1954))["drivers"]
    assert sum(r["position"] == 1 for r in rows) == 1
    assert [r["position"] for r in rows[7:10]] == [8, 8, 8]
    assert rows[24]["points"] == 1.14
    assert rows[25]["points"] == 0.14
    assert rows[25]["position"] == 26
    assert rows[26:] and all(r["position"] is None and r["status"] == "NR" for r in rows[26:])
    _, entries, _ = StandingsRepository._parse_jolpica_drivers({
        "DriverStandings": [{"position":"1"}, {}, {"positionText":"-"}, {"positionText":"DSQ"}]
    })
    assert [r["position"] for r in entries] == [1, None, None, None]
    entries[1]["position"] = 1
    assert _snapshot_rows({"items":entries})[1]["position"] is None


def test_every_season_board_and_venue():
    total = 0
    for year in range(1950, 2027):
        board = json.loads(_season_board(year))
        assert board["season"] == year
        assert bool(board["constructors"]) == (year >= 1958)
        for group in ("drivers", "constructors"):
            rows = board[group]
            if rows:
                assert sum(r["position"] == 1 for r in rows) == 1
                assert all(r["wins"] <= r["podiums"] for r in rows)
        assert all(r["podium"][0]["position"] == 1 for r in board["races"])
        total += len(board["races"])
    venues = _load_circuits_catalog()
    assert len({v["circuit_id"] for v in venues}) == 78
    assert sum(v["races_held_count"] for v in venues) == total == 1172
    assert all(v["driver_record"]["wins"] >= 1 for v in venues)
    assert all(v["team_record"]["wins"] >= 1 for v in venues)


def test_all_historic_layouts_have_clean_paths():
    web = Path(__file__).resolve().parents[2] / "frontend"
    if not web.is_dir():
        import pytest
        pytest.skip("frontend assets not in backend container")
    layouts = json.loads((web / "src/data/raceLayouts.json").read_bytes())
    keys = {r[0] for year in layouts.values() for r in year.values()}
    assert len(keys) == 160
    assert sum(map(len, layouts.values())) == 1172
    for key in keys:
        svg = ElementTree.parse(web / f"public/circuits/layouts/{key}.svg")
        path, = svg.findall("{*}path")
        assert path.get("d") and not svg.findall("{*}text")
