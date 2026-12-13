"""Repository for versioned season seed/snapshot JSON files (2026 final & 2027 grid)."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any, Dict, List, Tuple

from app.core.config import SEED_DATA_DIR

logger = logging.getLogger(__name__)

_JSON_CACHE: Dict[str, Tuple[int, Dict[str, Any]]] = {}


def _load_json_fresh(filename: str) -> Dict[str, Any]:
    """Load JSON file and automatically invalidate when file mtime changes on disk."""
    path: Path = SEED_DATA_DIR / filename
    if not path.exists():
        logger.warning("%s not found at %s", filename, path)
        return {}
    mtime = path.stat().st_mtime_ns
    cached = _JSON_CACHE.get(filename)
    if cached and cached[0] == mtime:
        return cached[1]
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)
    _JSON_CACHE[filename] = (mtime, data)
    return data


def load_season_2026() -> Dict[str, Any]:
    """Load final 2026 season snapshot from backend/app/data/season_2026.json."""
    return _load_json_fresh("season_2026.json")


def load_season_2027() -> Dict[str, Any]:
    """Load 2027 season hub seed from backend/app/data/season_2027.json."""
    return _load_json_fresh("season_2027.json")


def load_constructors_history() -> Dict[str, Any]:
    """Load rich historical constructor career profiles from constructors_history.json."""
    return _load_json_fresh("constructors_history.json").get("constructors", {})


def get_2027_grid_flat() -> List[Dict[str, Any]]:
    """Return flat 22-car grid reference list from season_2027.json for live/replay defaults."""
    data = load_season_2027()
    grid: List[Dict[str, Any]] = []
    for team in data.get("teams", []):
        colour = team.get("color", "#FFFFFF").lstrip("#")
        team_name = team.get("constructor_name", "Team")
        constructor_id = team.get("constructor_id", "unknown")
        for d in team.get("drivers", []):
            grid.append(
                {
                    "driver_id": d["driver_id"],
                    "driver_number": d["driver_number"],
                    "driver_code": d["driver_code"],
                    "driver_name": f"{d['given_name']} {d['family_name']}".strip(),
                    "team_name": team_name,
                    "constructor_id": constructor_id,
                    "team_colour": colour,
                }
            )
    return grid
