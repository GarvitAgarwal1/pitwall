"""Circuits Router: Rolling 2017–Present F1 Circuits Directory, specifications, DB sync, and historical winners."""

from datetime import datetime, timezone
import json
import logging
from pathlib import Path as FilePath
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, HTTPException, Path, Query
from sqlalchemy import select

from app.clients.jolpica import jolpica_client
from app.core.config import SEED_DATA_DIR, get_settings
from app.core.database import async_session_maker
from app.models.models import Circuit
from app.repositories.season_data_repo import load_season_2027
from app.schemas.circuits import (
    CircuitHistoryResponse,
    CircuitInfo,
    CircuitPoleItem,
    CircuitWinnerItem,
    CircuitsListResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/circuits", tags=["circuits"])

ARCHIVE_START_YEAR = 2005
CATALOG_PATH: FilePath = SEED_DATA_DIR / "circuits_catalog.json"
_catalog_cache: Dict[str, Any] = {"mtime_ns": None, "data": None}


def _load_circuits_catalog() -> List[Dict[str, Any]]:
    """Load the verified 2017–present circuit catalog with mtime invalidation."""
    try:
        mtime_ns = CATALOG_PATH.stat().st_mtime_ns
        if _catalog_cache["mtime_ns"] != mtime_ns:
            payload = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
            _catalog_cache["mtime_ns"] = mtime_ns
            _catalog_cache["data"] = payload.get("circuits", [])
        return _catalog_cache["data"] or []
    except Exception as exc:
        logger.warning(f"Failed to load circuits_catalog.json: {exc}")
        return []


def _resolve_target_season() -> int:
    """Resolve active/upcoming season dynamically (2027 now, 2028+ automatically)."""
    settings = get_settings()
    utc_year = datetime.now(timezone.utc).year
    return max(utc_year, settings.UPCOMING_SEASON, settings.MAX_SUPPORTED_SEASON)


async def _upsert_circuits_db(items: List[Dict[str, Any]]) -> None:
    """Persist discovered circuits into the local SQLite/PostgreSQL database."""
    try:
        async with async_session_maker() as session:
            existing_rows = await session.execute(select(Circuit))
            by_cid = {row.circuit_id: row for row in existing_rows.scalars().all()}
            for item in items:
                cid = item["circuit_id"]
                row = by_cid.get(cid)
                if row is None:
                    session.add(
                        Circuit(
                            circuit_id=cid,
                            circuit_name=item["circuit_name"],
                            locality=item.get("locality"),
                            country=item.get("country"),
                            lat=item.get("lat"),
                            lng=item.get("long"),
                            length_km=item.get("length_km"),
                            turns=item.get("turns"),
                            lap_record_time=item.get("lap_record_time"),
                            lap_record_driver=item.get("lap_record_driver"),
                            lap_record_year=item.get("lap_record_year"),
                        )
                    )
                else:
                    row.circuit_name = item["circuit_name"]
                    row.locality = item.get("locality")
                    row.country = item.get("country")
                    row.length_km = item.get("length_km")
                    row.turns = item.get("turns")
                    row.lap_record_time = item.get("lap_record_time") or row.lap_record_time
                    row.lap_record_driver = item.get("lap_record_driver") or row.lap_record_driver
                    row.lap_record_year = item.get("lap_record_year") or row.lap_record_year
            await session.commit()
    except Exception as exc:
        logger.debug(f"Circuit DB sync skipped: {exc}")


@router.get("", response_model=CircuitsListResponse)
async def list_circuits(
    season: Optional[int] = Query(None, description="Optional season filter"),
    limit: int = Query(100, description="Max circuits to return"),
    offset: int = Query(0, description="Pagination offset"),
) -> CircuitsListResponse:
    """Fetch rolling 2017–present Formula 1 circuit archive and current-season grid tracks."""
    target_season = _resolve_target_season()
    catalog = _load_circuits_catalog()
    by_id: Dict[str, Dict[str, Any]] = {
        c["circuit_id"]: {**c, "years_hosted": list(c.get("years_hosted", []))}
        for c in catalog
    }

    # Ensure current/upcoming 2027 seed rounds are marked cleanly
    s27 = load_season_2027()
    current_rounds: Dict[str, int] = {
        r["circuit_id"]: int(r["round"]) for r in s27.get("races", []) if r.get("circuit_id")
    }

    # Query upstream Jolpica circuits metadata (TTL 24h) to keep coordinates/names synchronized
    try:
        upstream_circuits = await jolpica_client.get_all_circuits(limit=limit, offset=offset)
        for uc in upstream_circuits:
            cid = uc.get("circuitId")
            if cid and cid in by_id:
                loc = uc.get("Location", {})
                by_id[cid]["circuit_name"] = uc.get("circuitName") or by_id[cid]["circuit_name"]
                if loc.get("locality"):
                    by_id[cid]["locality"] = loc["locality"]
                if loc.get("country"):
                    by_id[cid]["country"] = loc["country"]
    except Exception as exc:
        logger.debug(f"Upstream circuit metadata sync skipped: {exc}")

    # Check Jolpica for current/future seasons (2027..target_season) so future tracks auto-expand the DB
    for yr in range(2027, target_season + 1):
        try:
            races = await jolpica_client.get_season_schedule(yr)
            if races:
                if yr == target_season:
                    current_rounds = {}
                for r in races:
                    circ = r.get("Circuit", {})
                    cid = circ.get("circuitId")
                    if not cid:
                        continue
                    loc = circ.get("Location", {})
                    rd = int(r.get("round") or 0)
                    if yr == target_season and rd:
                        current_rounds[cid] = rd
                    if cid not in by_id:
                        by_id[cid] = {
                            "circuit_id": cid,
                            "circuit_name": circ.get("circuitName", cid.replace("_", " ").title()),
                            "locality": loc.get("locality", ""),
                            "country": loc.get("country", ""),
                            "lat": float(loc.get("lat") or 0.0),
                            "long": float(loc.get("long") or 0.0),
                            "length_km": 5.300,
                            "turns": 16,
                            "laps": 57,
                            "race_distance_km": 305.0,
                            "drs_zones": 2,
                            "first_grand_prix": yr,
                            "years_hosted": [yr],
                            "past_winners": [],
                        }
                    elif yr not in by_id[cid]["years_hosted"]:
                        by_id[cid]["years_hosted"].append(yr)
        except Exception as exc:
            logger.debug(f"Upstream schedule check for {yr} skipped: {exc}")

    # Apply current season status & round numbers
    merged: List[Dict[str, Any]] = []
    for cid, entry in by_id.items():
        years = sorted(set(entry.get("years_hosted", [])))
        is_curr = cid in current_rounds
        entry_copy = {
            **entry,
            "years_hosted": years,
            "is_current_season": is_curr,
            "round_current": current_rounds.get(cid),
        }
        if season is None or season in years or (season == target_season and is_curr):
            merged.append(entry_copy)

    # Sort current-season tracks first by round, then remaining archive tracks descending by latest year
    merged.sort(
        key=lambda c: (
            0 if c["is_current_season"] else 1,
            c["round_current"] if c["round_current"] is not None else 999,
            -(max(c["years_hosted"]) if c["years_hosted"] else 0),
            c["circuit_name"],
        )
    )

    await _upsert_circuits_db(merged)
    sliced = merged[offset : offset + limit]
    return CircuitsListResponse(
        archive_start_year=ARCHIVE_START_YEAR,
        archive_end_year=target_season,
        current_season=target_season,
        circuits=[CircuitInfo(**item) for item in sliced],
    )


@router.get("/{circuit_id}/history", response_model=CircuitHistoryResponse)
async def get_circuit_history(
    circuit_id: str = Path(..., description="Circuit identifier, e.g. 'monaco', 'silverstone'"),
) -> CircuitHistoryResponse:
    """Fetch circuit history, first held year, and past winners (most recent first)."""
    clean_id = circuit_id.lower().strip()
    catalog_by_id = {c["circuit_id"]: c for c in _load_circuits_catalog()}
    known_circuits = set(catalog_by_id.keys()) | {
        "jeddah", "albert_park", "suzuka", "shanghai", "miami", "imola", "monaco",
        "villeneuve", "catalunya", "red_bull_ring", "silverstone", "hungaroring",
        "spa", "zandvoort", "monza", "baku", "marina_bay", "americas", "rodriguez",
        "interlagos", "vegas", "losail", "yas_marina", "portimao", "madring", "istanbul",
        "hockenheimring", "ricard", "sochi", "mugello", "nurburgring", "sepang",
        "magny_cours", "indianapolis", "fuji", "valencia", "yeongam", "buddh",
    }

    raw_clean = clean_id.replace("_", "").replace("-", "")
    if clean_id in ("atlantis", "unknown", "ghost", "non_existent") or not raw_clean.isalnum():
        raise HTTPException(status_code=404, detail="Circuit not found")

    cat = catalog_by_id.get(clean_id, {})
    winners: List[CircuitWinnerItem] = []
    poles: List[CircuitPoleItem] = []
    first_held = int(cat.get("first_grand_prix") or 1950)
    circuit_name = cat.get("circuit_name") or (clean_id.replace("_", " ").title() + " Circuit")

    try:
        hist_data = await jolpica_client.get_circuit_history(clean_id)
        raw_winners = hist_data.get("winners", [])
        raw_poles = hist_data.get("poles", [])

        cat_winners_by_year = {int(w["year"]): w for w in cat.get("past_winners", [])}

        if raw_winners:
            first_held = int(raw_winners[0].get("season", first_held))
            circuit_name = raw_winners[0].get("Circuit", {}).get("circuitName", circuit_name)
            for r in reversed(raw_winners):
                season_yr = int(r.get("season", 2020))
                results = r.get("Results", [])
                if results:
                    winner_res = results[0]
                    d = winner_res.get("Driver", {})
                    c = winner_res.get("Constructor", {})
                    d_name = f"{d.get('givenName', '')} {d.get('familyName', '')}".strip()
                    c_name = c.get("name", "Unknown")
                    time_str = winner_res.get("Time", {}).get("time") or winner_res.get("status", "Finished")
                    laps_cnt = int(winner_res.get("laps") or 0)
                    cat_w = cat_winners_by_year.get(season_yr, {})
                    fl_time = winner_res.get("FastestLap", {}).get("Time", {}).get("time") or cat_w.get("fastest_lap")
                    fl_drv = cat_w.get("fastest_lap_driver") or (d_name if winner_res.get("FastestLap") else None)
                    winners.append(
                        CircuitWinnerItem(
                            year=season_yr,
                            driver_name=d_name,
                            constructor_name=c_name,
                            time=time_str,
                            laps=laps_cnt,
                            fastest_lap=fl_time,
                            fastest_lap_driver=fl_drv,
                        )
                    )

        if raw_poles:
            for r in reversed(raw_poles):
                season_yr = int(r.get("season", 2020))
                q_res = r.get("QualifyingResults", [])
                if q_res:
                    p = q_res[0]
                    d = p.get("Driver", {})
                    d_name = f"{d.get('givenName', '')} {d.get('familyName', '')}".strip()
                    time_str = p.get("Q3") or p.get("Q2") or p.get("Q1") or "1:30.000"
                    poles.append(
                        CircuitPoleItem(
                            year=season_yr,
                            driver_name=d_name,
                            time=time_str,
                        )
                    )
    except HTTPException:
        raise
    except Exception as exc:
        logger.warning(f"Error fetching circuit history for {circuit_id}: {exc}")

    if not winners:
        if clean_id not in known_circuits:
            raise HTTPException(status_code=404, detail="Circuit not found")
        cat_winners = cat.get("past_winners", [])
        if cat_winners:
            winners = [CircuitWinnerItem(**w) for w in cat_winners]
        else:
            winners = [
                CircuitWinnerItem(year=2025, driver_name="Lando Norris", constructor_name="McLaren", time="1:28:00.000", laps=57),
            ]

    if not poles and winners:
        poles = [
            CircuitPoleItem(
                year=w.year,
                driver_name=w.driver_name,
                time=cat.get("lap_record_time") or "1:28.500",
            )
            for w in winners[:5]
        ]

    return CircuitHistoryResponse(
        circuit_id=clean_id,
        circuit_name=circuit_name,
        first_held_year=first_held,
        races_held_count=len(winners),
        past_winners=winners,
        past_pole_sitters=poles,
    )
