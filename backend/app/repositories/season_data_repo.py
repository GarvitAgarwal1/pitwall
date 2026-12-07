"""Repository for versioned season seed/snapshot JSON files (2026 final & 2027 grid)."""

from __future__ import annotations

import json
import logging
from functools import lru_cache
from typing import Any, Dict, List

from app.core.config import SEED_DATA_DIR

logger = logging.getLogger(__name__)


@lru_cache(maxsize=4)
def load_season_2026() -> Dict[str, Any]:
    """Load final 2026 season snapshot from backend/app/data/season_2026.json."""
    path = SEED_DATA_DIR / "season_2026.json"
    if not path.exists():
        logger.warning("season_2026.json not found at %s", path)
        return {}
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


@lru_cache(maxsize=4)
def load_season_2027() -> Dict[str, Any]:
    """Load 2027 season hub seed from backend/app/data/season_2027.json."""
    path = SEED_DATA_DIR / "season_2027.json"
    if not path.exists():
        logger.warning("season_2027.json not found at %s", path)
        return {}
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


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
