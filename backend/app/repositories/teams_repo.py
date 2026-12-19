"""Repository for 2027 11-Team Grid and 1950–2026 Historical Constructors."""

from __future__ import annotations

import asyncio
import logging
from typing import Any, Dict, List, Optional

from app.clients.jolpica import jolpica_client
from app.core.cache import cache
from app.repositories.season_data_repo import (
    load_constructors_history,
    load_season_2027,
)
from app.repositories.standings_repo import standings_repo

logger = logging.getLogger(__name__)


class TeamsRepository:
    """Provides rich 2027 11-team profiles, career dossiers, and historical constructors."""

    def get_2027_teams(self) -> List[Dict[str, Any]]:
        return load_season_2027().get("teams", [])

    def get_2027_team(self, team_id: str) -> Optional[Dict[str, Any]]:
        key = team_id.strip().lower()
        for t in self.get_2027_teams():
            if t["constructor_id"].lower() == key or key in t["constructor_name"].lower():
                return t
        return None

    async def get_team_career(self, team_id: str) -> Optional[Dict[str, Any]]:
        """Build complete constructor career dossier (stats, WCC/WDC history, photos, drivers)."""
        team = self.get_2027_team(team_id)
        if not team:
            return None

        cid = team["constructor_id"]
        cache_key = f"teams:career:v3:{cid}"
        cached = await cache.get(cache_key)
        if isinstance(cached, dict) and cached.get("constructor_id") == cid:
            return {**cached, **team}

        history_map = load_constructors_history()
        hist = history_map.get(cid, {})
        jolpica_id = hist.get("jolpica_id", cid)

        all_drivers: List[Dict[str, Any]] = []
        landmark_wins: List[Dict[str, Any]] = []

        if jolpica_id and cid != "cadillac":
            try:
                drv_res, wins_res = await asyncio.wait_for(
                    asyncio.gather(
                        jolpica_client.get_constructor_drivers(jolpica_id, limit=120),
                        jolpica_client.get_constructor_wins(jolpica_id, limit=12),
                        return_exceptions=True,
                    ),
                    timeout=4.0,
                )
                if isinstance(drv_res, list):
                    all_drivers = [
                        {
                            "driver_id": d.get("driverId", ""),
                            "code": d.get("code", ""),
                            "name": f"{d.get('givenName', '')} {d.get('familyName', '')}".strip(),
                            "nationality": d.get("nationality", ""),
                            "number": d.get("permanentNumber"),
                        }
                        for d in drv_res
                        if d.get("familyName")
                    ]
                if isinstance(wins_res, dict):
                    for race in wins_res.get("races", []):
                        res0 = (race.get("Results") or [{}])[0]
                        drv0 = res0.get("Driver", {})
                        landmark_wins.append(
                            {
                                "season": race.get("season", ""),
                                "round": race.get("round", ""),
                                "race_name": race.get("raceName", ""),
                                "circuit": race.get("Circuit", {}).get("circuitName", ""),
                                "date": race.get("date", ""),
                                "driver": f"{drv0.get('givenName', '')} {drv0.get('familyName', '')}".strip(),
                                "time": (res0.get("Time") or {}).get("time", ""),
                            }
                        )
            except Exception as exc:
                logger.debug("Jolpica constructor enrichment skipped for %s: %s", cid, exc)

        result = {
            **team,
            "founded_year": hist.get("founded_year"),
            "first_entry": hist.get("first_entry"),
            "lineage": hist.get("lineage"),
            "career_summary": hist.get("career_summary"),
            "career_stats": hist.get("career_stats", {}),
            "wcc_years": hist.get("wcc_years", []),
            "wdc_champions": hist.get("wdc_champions", []),
            "notable_drivers": hist.get("notable_drivers", []),
            "milestones": hist.get("milestones", []),
            "photos": hist.get("photos", []),
            "all_time_drivers": all_drivers,
            "first_recorded_wins": landmark_wins,
        }
        ttl = 86400 if (all_drivers or cid == "cadillac") else 300
        await cache.set(cache_key, result, ttl=ttl)
        return result

    async def get_historical_constructors(self, season: int) -> Dict[str, Any]:
        cache_key = f"teams:history:v3:{season}"
        cached = await cache.get(cache_key)
        if isinstance(cached, dict) and "standings" in cached:
            return cached

        standings_res, raw_res = await asyncio.gather(
            standings_repo.get_constructor_standings(str(season)),
            jolpica_client.get_all_constructors(limit=100),
            return_exceptions=True,
        )
        rnd, items, note = (None, [], None)
        if not isinstance(standings_res, Exception):
            rnd, items, note = standings_res
        raw_list = [] if isinstance(raw_res, Exception) or not isinstance(raw_res, list) else raw_res
        payload = {
            "season": season,
            "round": rnd,
            "era_notice": note,
            "standings": items,
            "registry_count": len(raw_list),
        }
        if items:
            await cache.set(cache_key, payload, ttl=86400)
        return payload


teams_repo = TeamsRepository()
