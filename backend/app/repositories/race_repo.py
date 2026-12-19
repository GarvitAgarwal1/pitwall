"""Repository for Race Calendars, Results, Qualifying, Sprints, and OpenF1 Session Lookup."""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional

from app.clients.jolpica import jolpica_client
from app.clients.openf1 import openf1_client
from app.core.config import settings
from app.repositories.season_data_repo import (
    get_2027_grid_flat,
    load_season_2026,
    load_season_2027,
)

logger = logging.getLogger(__name__)


class RaceRepository:
    """Data access layer uniting Jolpica-F1 (1950–2027), OpenF1 (2023–2026), and seed snapshots."""

    async def get_schedule(self, season: str) -> List[Dict[str, Any]]:
        year = settings.CURRENT_SEASON if season == "current" else int(season)

        if year == 2027:
            seed = load_season_2027()
            seed_races = seed.get("races", [])
            # Keep the reviewed off-season schedule in sync with the directory.
            # A partial remote calendar must not replace confirmed race weekends.
            if (settings.OFF_SEASON_MODE and len(seed_races) == seed.get("total_rounds")
                    and seed_races and all(r.get("sessions") for r in seed_races)):
                return seed_races
            try:
                live_races = await jolpica_client.get_race_schedule("2027")
                if live_races and len(live_races) >= 20:
                    formatted = self._format_jolpica_schedule(live_races, year)
                    # Preserve seed Sprint, venue timezone & session schedule metadata
                    seed_by_circuit = {s.get("circuit_id"): s for s in seed_races}
                    for item in formatted:
                        seed_match = seed_by_circuit.get(item.get("circuit_id"))
                        if not seed_match:
                            continue
                        if not item.get("is_sprint") and seed_match.get("is_sprint"):
                            item["is_sprint"] = True
                            item["sprint_date"] = seed_match.get("sprint_date")
                        for extra_key in ("start_date", "end_date", "venue_tz", "sessions"):
                            if seed_match.get(extra_key) and not item.get(extra_key):
                                item[extra_key] = seed_match[extra_key]
                    return formatted
            except Exception as exc:
                logger.debug("2027 Jolpica schedule fallback to seed: %s", exc)
            return seed_races

        try:
            races = await jolpica_client.get_race_schedule(str(year))
            if races:
                return self._format_jolpica_schedule(races, year)
        except Exception as exc:
            logger.warning("Failed fetching schedule for %s: %s", year, exc)

        if year == 2026:
            return load_season_2026().get("races", [])
        return []

    @staticmethod
    def _format_jolpica_schedule(raw_races: List[Dict[str, Any]], year: int) -> List[Dict[str, Any]]:
        items: List[Dict[str, Any]] = []
        for r in raw_races:
            circuit = r.get("Circuit", {})
            loc = circuit.get("Location", {})
            items.append(
                {
                    "round": int(r.get("round", 1)),
                    "race_name": r.get("raceName", "Grand Prix"),
                    "circuit_id": circuit.get("circuitId", "unknown"),
                    "circuit_name": circuit.get("circuitName", "Unknown Circuit"),
                    "locality": loc.get("locality", ""),
                    "country": loc.get("country", ""),
                    "date": r.get("date", ""),
                    "time": r.get("time"),
                    "sprint_date": r.get("Sprint", {}).get("date") if "Sprint" in r else None,
                    "is_sprint": "Sprint" in r,
                    "is_completed": year <= settings.CURRENT_SEASON,
                }
            )
        return items

    async def resolve_openf1_session_key(
        self, season: int, round_num: int, session_name: str = "Race"
    ) -> Optional[int]:
        """Resolve an OpenF1 session_key for 2023–2026 race weekends cleanly by date & venue."""
        if season < settings.TELEMETRY_MIN_SEASON or season > settings.CURRENT_SEASON:
            return None
        try:
            schedule = await self.get_schedule(str(season))
            target = next((r for r in schedule if int(r.get("round", 0)) == round_num), None)
            sessions = await openf1_client.get_sessions(year=season, session_name=session_name)
            if not sessions:
                return None
            if target:
                target_date = str(target.get("date", ""))[:10]
                if target_date:
                    for s in sessions:
                        if str(s.get("date_start", ""))[:10] == target_date:
                            return int(s["session_key"])

                country = target.get("country", "").lower()
                locality = target.get("locality", "").lower()
                country_aliases = {
                    "uae": "united arab emirates",
                    "uk": "great britain",
                    "usa": "united states",
                }
                locality_aliases = {
                    "abu dhabi": "yas marina",
                    "são paulo": "sao paulo",
                    "monte-carlo": "monaco",
                }
                c_norm = country_aliases.get(country, country)
                l_norm = locality_aliases.get(locality, locality)
                for s in sessions:
                    sc = str(s.get("country_name", "")).lower()
                    sl = str(s.get("location", "")).lower()
                    if (c_norm and c_norm in sc) or (l_norm and l_norm in sl):
                        return int(s["session_key"])
            if 0 < round_num <= len(sessions):
                return int(sessions[round_num - 1]["session_key"])
            return int(sessions[0]["session_key"])
        except Exception as exc:
            logger.debug("OpenF1 session lookup failed for %s R%s: %s", season, round_num, exc)
            return None

    async def get_race_results(self, season: str, round_num: int) -> Dict[str, Any]:
        return await jolpica_client.get_race_results(season, round_num)

    async def get_qualifying_results(self, season: str, round_num: int) -> Dict[str, Any]:
        return await jolpica_client.get_qualifying_results(season, round_num)

    async def get_sprint_results(self, season: str, round_num: int) -> Dict[str, Any]:
        return await jolpica_client.get_sprint_results(season, round_num)

    async def get_season_results(self, season: str) -> List[Dict[str, Any]]:
        return await jolpica_client.get_season_results(season)

    async def get_season_qualifying(self, season: str) -> List[Dict[str, Any]]:
        return await jolpica_client.get_season_qualifying(season)

    async def get_season_sprints(self, season: str) -> List[Dict[str, Any]]:
        return await jolpica_client.get_season_sprints(season)

    def get_default_grid(self) -> List[Dict[str, Any]]:
        return get_2027_grid_flat()


race_repo = RaceRepository()
