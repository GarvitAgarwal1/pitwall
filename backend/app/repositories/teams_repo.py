"""Repository for 2027 11-Team Grid and 1950–2026 Historical Constructors."""

from __future__ import annotations

from typing import Any, Dict, List, Optional

from app.clients.jolpica import jolpica_client
from app.repositories.season_data_repo import load_season_2027
from app.repositories.standings_repo import standings_repo


class TeamsRepository:
    """Provides rich 2027 11-team profiles and 1950–2026 historical constructors."""

    def get_2027_teams(self) -> List[Dict[str, Any]]:
        return load_season_2027().get("teams", [])

    def get_2027_team(self, team_id: str) -> Optional[Dict[str, Any]]:
        key = team_id.strip().lower()
        for t in self.get_2027_teams():
            if t["constructor_id"].lower() == key or key in t["constructor_name"].lower():
                return t
        return None

    async def get_historical_constructors(self, season: int) -> Dict[str, Any]:
        rnd, items, note = await standings_repo.get_constructor_standings(str(season))
        try:
            raw_list = await jolpica_client.get_all_constructors(limit=100)
        except Exception:
            raw_list = []
        return {
            "season": season,
            "round": rnd,
            "era_notice": note,
            "standings": items,
            "registry_count": len(raw_list),
        }


teams_repo = TeamsRepository()
