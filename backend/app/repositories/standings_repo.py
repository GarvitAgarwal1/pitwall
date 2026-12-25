"""Repository for Championship Standings (1950–2027) with DB snapshot & seed support."""

from __future__ import annotations

import hashlib
import json
import logging
from typing import Any, Dict, List, Optional, Tuple
from sqlalchemy import select

from app.clients.jolpica import jolpica_client
from app.core.config import settings
from app.core.database import async_session_maker
from app.models.models import StandingsSnapshot
from app.repositories.season_data_repo import load_season_2026, load_season_2027

logger = logging.getLogger(__name__)


def _rank(item):
    # Some historical results have no numeric rank, including exclusions.
    value = str(item.get("positionText") or item.get("position") or "")
    return int(value) if value.isdecimal() and int(value) > 0 else None


def _snapshot_rows(snapshot):
    # Older snapshots assigned missing positions to the champion.
    return [{**row, "position": None} if index and row.get("position") == 1 and not row.get("points") else row
            for index, row in enumerate(snapshot["items"])]


class StandingsRepository:
    """Fetches and caches driver/constructor standings across 1950–2027."""

    def __init__(self) -> None:
        self._snapshot_hashes: Dict[tuple, str] = {}

    def resolve_season(self, season: str) -> int:
        if season == "current":
            return settings.CURRENT_SEASON
        return int(season)

    async def _get_db_snapshot(
        self, season: int, kind: str, round_num: int = 0
    ) -> Optional[Dict[str, Any]]:
        try:
            async with async_session_maker() as session:
                stmt = select(StandingsSnapshot).where(
                    StandingsSnapshot.season == season,
                    StandingsSnapshot.kind == kind,
                    StandingsSnapshot.round_number == round_num,
                )
                row = (await session.execute(stmt)).scalar_one_or_none()
                if row:
                    return json.loads(row.payload_json)
        except Exception as exc:
            logger.debug("Standings DB snapshot lookup skipped: %s", exc)
        return None

    async def _save_db_snapshot(
        self, season: int, kind: str, payload: Dict[str, Any], round_num: int = 0
    ) -> None:
        serialized = json.dumps(payload, sort_keys=True)
        digest = hashlib.md5(serialized.encode("utf-8")).hexdigest()
        snap_key = (season, kind, round_num)
        if self._snapshot_hashes.get(snap_key) == digest:
            return
        try:
            async with async_session_maker() as session:
                stmt = select(StandingsSnapshot).where(
                    StandingsSnapshot.season == season,
                    StandingsSnapshot.kind == kind,
                    StandingsSnapshot.round_number == round_num,
                )
                existing = (await session.execute(stmt)).scalar_one_or_none()
                if existing:
                    if existing.payload_json == serialized:
                        self._snapshot_hashes[snap_key] = digest
                        return
                    existing.payload_json = serialized
                else:
                    session.add(
                        StandingsSnapshot(
                            season=season,
                            kind=kind,
                            round_number=round_num,
                            payload_json=serialized,
                        )
                    )
                await session.commit()
                self._snapshot_hashes[snap_key] = digest
        except Exception as exc:
            logger.debug("Standings DB snapshot save skipped: %s", exc)

    async def get_driver_standings(
        self, season_str: str
    ) -> Tuple[Optional[int], List[Dict[str, Any]], Optional[str]]:
        """
        Return (round_num, standings_items, era_note).
        Supports 1950–2026 historical/completed and 2027 pre-season grid.
        """
        year = self.resolve_season(season_str)

        # 2027 Pre-Season / Live Entry Grid
        if year == 2027:
            try:
                data = await jolpica_client.get_driver_standings("2027")
                lists = data.get("StandingsTable", {}).get("StandingsLists", [])
                if lists:
                    return self._parse_jolpica_drivers(lists[0])
            except Exception as exc:
                logger.debug("2027 live standings not populated yet: %s", exc)

            seed = load_season_2027()
            items: List[Dict[str, Any]] = []
            pos = 1
            for team in seed.get("teams", []):
                for d in team.get("drivers", []):
                    items.append(
                        {
                            "position": pos,
                            "points": 0.0,
                            "wins": 0,
                            "driver_id": d["driver_id"],
                            "driver_number": d["driver_number"],
                            "driver_code": d["driver_code"],
                            "given_name": d["given_name"],
                            "family_name": d["family_name"],
                            "nationality": d["nationality"],
                            "constructor_id": team["constructor_id"],
                            "constructor_name": team["constructor_name"],
                        }
                    )
                    pos += 1
            return 0, items, "2027 Pre-Season Grid (0 Rounds Completed)"

        # Try Jolpica for 1950–2026 (L1 RAM cached inside jolpica_client; _save_db_snapshot deduplicates DB commits)
        try:
            data = await jolpica_client.get_driver_standings(str(year))
            lists = data.get("StandingsTable", {}).get("StandingsLists", [])
            if lists:
                rnd, items, note = self._parse_jolpica_drivers(lists[0])
                if items:
                    await self._save_db_snapshot(year, "drivers", {"round": rnd, "items": items})
                    return rnd, items, note
        except Exception as exc:
            logger.warning("Jolpica driver standings failed for %s: %s", year, exc)

        # Check DB snapshot for completed seasons
        snap = await self._get_db_snapshot(year, "drivers")
        if snap and snap.get("items"):
            return snap.get("round"), _snapshot_rows(snap), None

        # Fallback to 2026 Final Championship Snapshot
        if year == 2026:
            s26 = load_season_2026()
            return s26.get("total_rounds", 23), s26.get("driver_standings", []), "2026 Final Classification"

        return None, [], f"Driver standings are unavailable for {year}."

    async def get_constructor_standings(
        self, season_str: str
    ) -> Tuple[Optional[int], List[Dict[str, Any]], Optional[str]]:
        """
        Return (round_num, constructor_standings, era_note).
        Gracefully handles pre-1958 seasons (WCC began in 1958).
        """
        year = self.resolve_season(season_str)

        if year < 1958:
            return (
                None,
                [],
                "The World Constructors' Championship was inaugurated in 1958. No constructor standings exist for 1950–1957.",
            )

        if year == 2027:
            try:
                data = await jolpica_client.get_constructor_standings("2027")
                lists = data.get("StandingsTable", {}).get("StandingsLists", [])
                if lists:
                    return self._parse_jolpica_constructors(lists[0])
            except Exception:
                pass

            seed = load_season_2027()
            items = [
                {
                    "position": idx,
                    "points": 0.0,
                    "wins": 0,
                    "constructor_id": team["constructor_id"],
                    "constructor_name": team["constructor_name"],
                    "nationality": team["nationality"],
                }
                for idx, team in enumerate(seed.get("teams", []), start=1)
            ]
            return 0, items, "2027 Pre-Season 11-Team Grid (0 Rounds Completed)"

        try:
            data = await jolpica_client.get_constructor_standings(str(year))
            lists = data.get("StandingsTable", {}).get("StandingsLists", [])
            if lists:
                rnd, items, note = self._parse_jolpica_constructors(lists[0])
                if items:
                    await self._save_db_snapshot(year, "constructors", {"round": rnd, "items": items})
                    return rnd, items, note
        except Exception as exc:
            logger.warning("Jolpica constructor standings failed for %s: %s", year, exc)

        snap = await self._get_db_snapshot(year, "constructors")
        if snap and snap.get("items"):
            return snap.get("round"), _snapshot_rows(snap), None

        if year == 2026:
            s26 = load_season_2026()
            return s26.get("total_rounds", 23), s26.get("constructor_standings", []), "2026 Final Classification"
        return None, [], f"Constructor standings are unavailable for {year}."

    @staticmethod
    def _parse_jolpica_drivers(standings_list: Dict[str, Any]) -> Tuple[Optional[int], List[Dict[str, Any]], Optional[str]]:
        rnd_raw = str(standings_list.get("round", ""))
        round_num = int(rnd_raw) if rnd_raw.isdigit() else None
        items: List[Dict[str, Any]] = []
        for item in standings_list.get("DriverStandings", []):
            driver = item.get("Driver", {})
            constructors = item.get("Constructors", [])
            constructor = constructors[0] if constructors else {}
            perm_num = driver.get("permanentNumber") or item.get("permanentNumber") or item.get("number")
            driver_num = int(perm_num) if perm_num and str(perm_num).isdigit() else None
            items.append(
                {
                    "position": _rank(item),
                    "points": float(item.get("points", 0.0)),
                    "wins": int(item.get("wins", 0)),
                    "driver_id": driver.get("driverId", "unknown"),
                    "driver_number": driver_num,
                    "driver_code": driver.get("code") or driver.get("driverId", "UNK")[:3].upper(),
                    "given_name": driver.get("givenName", ""),
                    "family_name": driver.get("familyName", ""),
                    "nationality": driver.get("nationality", ""),
                    "constructor_id": constructor.get("constructorId", "unknown"),
                    "constructor_name": constructor.get("name", "Unknown Team"),
                }
            )
        return round_num, items, None

    @staticmethod
    def _parse_jolpica_constructors(standings_list: Dict[str, Any]) -> Tuple[Optional[int], List[Dict[str, Any]], Optional[str]]:
        rnd_raw = str(standings_list.get("round", ""))
        round_num = int(rnd_raw) if rnd_raw.isdigit() else None
        items: List[Dict[str, Any]] = []
        for item in standings_list.get("ConstructorStandings", []):
            c = item.get("Constructor", {})
            items.append(
                {
                    "position": _rank(item),
                    "points": float(item.get("points", 0.0)),
                    "wins": int(item.get("wins", 0)),
                    "constructor_id": c.get("constructorId", "unknown"),
                    "constructor_name": c.get("name", "Unknown Team"),
                    "nationality": c.get("nationality", ""),
                }
            )
        return round_num, items, None


standings_repo = StandingsRepository()
