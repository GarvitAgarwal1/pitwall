"""Unified Live Timing & Session Replay Engine (22-Car Grid, Track Coordinates, Radio, Race Control)."""

from __future__ import annotations

from datetime import datetime, timezone
import logging
import math
from typing import Any, Dict, List, Optional

from app.clients.openf1 import openf1_client
from app.repositories.season_data_repo import get_2027_grid_flat, load_season_2026

logger = logging.getLogger(__name__)

# Official 2027 22-car grid reference (fallback-safe copy)
DEFAULT_GRID: List[Dict[str, Any]] = get_2027_grid_flat() or [
    {"driver_number": 12, "driver_code": "ANT", "driver_name": "Kimi Antonelli", "team_name": "Mercedes", "team_colour": "27F4D2"},
    {"driver_number": 63, "driver_code": "RUS", "driver_name": "George Russell", "team_name": "Mercedes", "team_colour": "27F4D2"},
    {"driver_number": 16, "driver_code": "LEC", "driver_name": "Charles Leclerc", "team_name": "Ferrari", "team_colour": "E8002D"},
    {"driver_number": 44, "driver_code": "HAM", "driver_name": "Lewis Hamilton", "team_name": "Ferrari", "team_colour": "E8002D"},
    {"driver_number": 3, "driver_code": "VER", "driver_name": "Max Verstappen", "team_name": "Red Bull Racing", "team_colour": "3671C6"},
    {"driver_number": 6, "driver_code": "HAD", "driver_name": "Isack Hadjar", "team_name": "Red Bull Racing", "team_colour": "3671C6"},
    {"driver_number": 4, "driver_code": "NOR", "driver_name": "Lando Norris", "team_name": "McLaren", "team_colour": "FF8000"},
    {"driver_number": 81, "driver_code": "PIA", "driver_name": "Oscar Piastri", "team_name": "McLaren", "team_colour": "FF8000"},
    {"driver_number": 14, "driver_code": "ALO", "driver_name": "Fernando Alonso", "team_name": "Aston Martin", "team_colour": "229971"},
    {"driver_number": 18, "driver_code": "STR", "driver_name": "Lance Stroll", "team_name": "Aston Martin", "team_colour": "229971"},
    {"driver_number": 10, "driver_code": "GAS", "driver_name": "Pierre Gasly", "team_name": "Alpine", "team_colour": "0093CC"},
    {"driver_number": 43, "driver_code": "COL", "driver_name": "Franco Colapinto", "team_name": "Alpine", "team_colour": "0093CC"},
    {"driver_number": 23, "driver_code": "ALB", "driver_name": "Alexander Albon", "team_name": "Williams", "team_colour": "64C4FF"},
    {"driver_number": 55, "driver_code": "SAI", "driver_name": "Carlos Sainz", "team_name": "Williams", "team_colour": "64C4FF"},
    {"driver_number": 30, "driver_code": "LAW", "driver_name": "Liam Lawson", "team_name": "Racing Bulls", "team_colour": "6692FF"},
    {"driver_number": 41, "driver_code": "LIN", "driver_name": "Arvid Lindblad", "team_name": "Racing Bulls", "team_colour": "6692FF"},
    {"driver_number": 87, "driver_code": "BEA", "driver_name": "Oliver Bearman", "team_name": "Haas", "team_colour": "B6BABD"},
    {"driver_number": 50, "driver_code": "CAM", "driver_name": "Rafael Câmara", "team_name": "Haas", "team_colour": "B6BABD"},
    {"driver_number": 27, "driver_code": "HUL", "driver_name": "Nico Hülkenberg", "team_name": "Audi", "team_colour": "F50537"},
    {"driver_number": 5, "driver_code": "BOR", "driver_name": "Gabriel Bortoleto", "team_name": "Audi", "team_colour": "F50537"},
    {"driver_number": 11, "driver_code": "PER", "driver_name": "Sergio Pérez", "team_name": "Cadillac", "team_colour": "D4AF37"},
    {"driver_number": 77, "driver_code": "BOT", "driver_name": "Valtteri Bottas", "team_name": "Cadillac", "team_colour": "D4AF37"},
]


# Curated 2023–2026 Featured Replay Sessions (always available offline + augmented by OpenF1)
FEATURED_REPLAY_SESSIONS: List[Dict[str, Any]] = [
    {
        "session_key": 202623,
        "season": 2026,
        "round": 23,
        "circuit_id": "yas_marina",
        "circuit_name": "Yas Marina Circuit",
        "session_name": "2026 Abu Dhabi GP — Title Finale",
        "country": "UAE",
        "date": "2026-12-06",
        "total_laps": 58,
        "highlight": "Kimi Antonelli clinches the 2026 World Championship for Mercedes.",
    },
    {
        "session_key": 202616,
        "season": 2026,
        "round": 16,
        "circuit_id": "madring",
        "circuit_name": "Madring Street Circuit",
        "session_name": "2026 Madrid GP — Inaugural Race",
        "country": "Spain",
        "date": "2026-09-13",
        "total_laps": 57,
        "highlight": "Charles Leclerc masters the banked La Monumental corner.",
    },
    {
        "session_key": 202601,
        "season": 2026,
        "round": 1,
        "circuit_id": "albert_park",
        "circuit_name": "Albert Park Circuit",
        "session_name": "2026 Australian GP — New Regs Opener",
        "country": "Australia",
        "date": "2026-03-08",
        "total_laps": 58,
        "highlight": "Audi and Cadillac debut on the expanded 22-car grid.",
    },
    {
        "session_key": 9662,
        "season": 2024,
        "round": 21,
        "circuit_id": "interlagos",
        "circuit_name": "Interlagos",
        "session_name": "2024 São Paulo GP — Wet Weather Masterclass",
        "country": "Brazil",
        "date": "2024-11-03",
        "total_laps": 69,
        "highlight": "P17 to P1 in torrential conditions.",
    },
    {
        "session_key": 9165,
        "season": 2024,
        "round": 1,
        "circuit_id": "bahrain",
        "circuit_name": "Bahrain International Circuit",
        "session_name": "2024 Bahrain GP — Season Opener",
        "country": "Bahrain",
        "date": "2024-03-02",
        "total_laps": 57,
        "highlight": "Reference telemetry baseline session.",
    },
]


class ReplayEngine:
    """
    Unified live timing simulation and historical replay engine.
    Produces synchronized TimingTower, TrackMap coordinates, Race Control,
    and Team Radio frames for any session (2023–2026) and lap.
    """

    def __init__(self, openf1=None) -> None:
        self.openf1 = openf1 or openf1_client
        self.total_laps_default = 57

    def _resolve_session_meta(self, session_key: int) -> Dict[str, Any]:
        for s in FEATURED_REPLAY_SESSIONS:
            if s["session_key"] == session_key:
                return s
        return {
            "session_key": session_key,
            "season": 2026,
            "round": 23,
            "circuit_id": "yas_marina",
            "circuit_name": "Yas Marina Circuit",
            "session_name": "2026 Abu Dhabi Grand Prix",
            "country": "UAE",
            "date": "2026-12-06",
            "total_laps": self.total_laps_default,
        }

    async def get_available_sessions(self, season: Optional[int] = None) -> List[Dict[str, Any]]:
        """List replayable 2023–2026 sessions from featured catalog + OpenF1."""
        sessions = list(FEATURED_REPLAY_SESSIONS)
        if season is not None and 2023 <= season <= 2026:
            filtered = [s for s in sessions if s["season"] == season]
            try:
                openf1_sessions = await self.openf1.get_sessions(year=season, session_name="Race")
                existing_keys = {s["session_key"] for s in filtered}
                for idx, osess in enumerate(openf1_sessions[:24], start=1):
                    skey = int(osess.get("session_key", 0))
                    if skey and skey not in existing_keys:
                        filtered.append(
                            {
                                "session_key": skey,
                                "season": season,
                                "round": idx,
                                "circuit_id": str(osess.get("circuit_short_name", "circuit")).lower().replace(" ", "_"),
                                "circuit_name": osess.get("circuit_short_name", "Grand Prix Circuit"),
                                "session_name": f"{season} {osess.get('country_name', 'Grand Prix')} GP",
                                "country": osess.get("country_name", ""),
                                "date": str(osess.get("date_start", ""))[:10],
                                "total_laps": 57,
                            }
                        )
            except Exception as exc:
                logger.debug("OpenF1 session listing skipped for %s: %s", season, exc)
            return filtered
        return sessions

    async def get_live_timing(
        self,
        session_key: int,
        simulated_lap: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Generate or fetch unified timing tower state for a session and lap."""
        meta = self._resolve_session_meta(session_key)
        total_laps = int(meta.get("total_laps", self.total_laps_default))
        current_lap = (
            min(max(simulated_lap, 1), total_laps)
            if simulated_lap is not None
            else min(25, total_laps)
        )

        real_drivers = await self.openf1.get_drivers(session_key=session_key)
        grid = real_drivers if real_drivers else DEFAULT_GRID

        # Order grid using 2026 finale 22-car grid when replaying 202623
        if session_key == 202623 and not real_drivers:
            s26 = load_season_2026().get("driver_standings", [])[:22]
            if s26:
                grid = [
                    {
                        "driver_number": d.get("driver_number") or (90 + idx),
                        "driver_code": d["driver_code"],
                        "driver_name": f"{d['given_name']} {d['family_name']}",
                        "team_name": d["constructor_name"],
                        "team_colour": self._team_hex(d["constructor_id"]),
                    }
                    for idx, d in enumerate(s26, start=1)
                ]

        real_laps = await self.openf1.get_laps(session_key=session_key)

        drivers_state: List[Dict[str, Any]] = []
        base_lap_time = 88.450

        cumulative_gap = 0.0
        for pos, d in enumerate(grid, start=1):
            driver_num = d.get("driver_number", pos)
            driver_code = d.get("name_acronym") or d.get("driver_code", f"D{driver_num}")
            driver_name = d.get("full_name") or d.get("driver_name", f"Driver {driver_num}")
            team_name = d.get("team_name", "Formula 1 Team")
            team_colour = str(d.get("team_colour", "FFFFFF")).lstrip("#")

            last_lap = None
            if real_laps:
                matching = [
                    l for l in real_laps
                    if l.get("driver_number") == driver_num and l.get("lap_number") == current_lap
                ]
                if matching:
                    last_lap = matching[0]

            tyre_age = (current_lap % 22) + (pos % 3) + 1
            compound = "HARD" if current_lap > 36 else ("MEDIUM" if current_lap > 17 else "SOFT")
            deg = tyre_age * 0.075
            pace_variance = (pos - 1) * 0.11

            if last_lap and last_lap.get("lap_duration"):
                last_lap_dur = round(float(last_lap["lap_duration"]), 3)
                s1 = float(last_lap.get("duration_sector_1") or 26.8)
                s2 = float(last_lap.get("duration_sector_2") or 36.4)
                s3 = float(last_lap.get("duration_sector_3") or 25.25)
            else:
                last_lap_dur = round(base_lap_time + pace_variance + deg, 3)
                s1 = round(26.5 + (pace_variance * 0.3) + (deg * 0.3), 3)
                s2 = round(36.2 + (pace_variance * 0.4) + (deg * 0.4), 3)
                s3 = round(last_lap_dur - s1 - s2, 3)

            best_lap_dur = round(base_lap_time + (pos * 0.045) + 0.120, 3)

            if pos == 1:
                gap_str = "LEADER"
                interval_str = "-"
            else:
                interval_val = round(0.65 + ((pos * 7) % 14) * 0.14, 3)
                cumulative_gap += interval_val
                gap_str = f"+{cumulative_gap:.3f}"
                interval_str = f"+{interval_val:.3f}"

            pit_stops = 2 if current_lap > 38 else (1 if current_lap > 18 else 0)
            in_pit = bool(current_lap in (18, 19, 38) and pos in (3, 8, 14))

            drivers_state.append(
                {
                    "position": pos,
                    "driver_number": driver_num,
                    "driver_code": driver_code,
                    "driver_name": driver_name,
                    "team_name": team_name,
                    "team_colour": team_colour,
                    "gap_to_leader": gap_str,
                    "interval": interval_str,
                    "last_lap_time": last_lap_dur,
                    "best_lap_time": best_lap_dur,
                    "sector_1": s1,
                    "sector_2": s2,
                    "sector_3": s3,
                    "pit_stop_count": pit_stops,
                    "tyre_compound": compound,
                    "tyre_age": tyre_age,
                    "in_pit": in_pit,
                }
            )

        status = "ACTIVE"
        if current_lap in (15, 16):
            status = "VSC"
        elif current_lap in (28, 29, 30):
            status = "SAFETY_CAR"
        elif current_lap >= total_laps:
            status = "FINISHED"

        return {
            "session_key": session_key,
            "session_name": meta.get("session_name", "Grand Prix Race"),
            "circuit_id": meta.get("circuit_id", "yas_marina"),
            "current_lap": current_lap,
            "total_laps": total_laps,
            "status": status,
            "drivers": drivers_state,
        }

    async def get_race_control(
        self,
        session_key: int,
        simulated_lap: Optional[int] = None,
    ) -> Dict[str, Any]:
        """Fetch or synthesize race control alerts and penalties."""
        meta = self._resolve_session_meta(session_key)
        total_laps = int(meta.get("total_laps", self.total_laps_default))
        current_lap = simulated_lap if simulated_lap is not None else min(25, total_laps)

        real_rc = await self.openf1.get_race_control(session_key=session_key)
        messages: List[Dict[str, Any]] = []
        penalties: List[Dict[str, Any]] = []

        if real_rc:
            for item in real_rc:
                item_lap = item.get("lap_number")
                if item_lap is None or item_lap <= current_lap:
                    messages.append(
                        {
                            "date": item.get("date", datetime.now(timezone.utc).isoformat()),
                            "lap_number": item_lap,
                            "category": item.get("category", "Flag"),
                            "flag": item.get("flag"),
                            "scope": item.get("scope", "Track"),
                            "message": item.get("message", ""),
                        }
                    )
        else:
            events = [
                (1, "Flag", "GREEN", "Track", "GREEN LIGHT - PIT EXIT OPEN"),
                (2, "Drs", None, "Track", "DRS ENABLED"),
                (12, "Flag", "YELLOW", "Sector", "YELLOW FLAG IN SECTOR 2"),
                (13, "Flag", "CLEAR", "Sector", "CLEAR IN SECTOR 2"),
                (15, "SafetyCar", "VSC", "Track", "VIRTUAL SAFETY CAR DEPLOYED"),
                (17, "SafetyCar", "CLEAR", "Track", "VSC ENDING - TRACK CLEAR"),
                (28, "SafetyCar", "SAFETY_CAR", "Track", "SAFETY CAR DEPLOYED"),
                (31, "SafetyCar", "CLEAR", "Track", "SAFETY CAR IN THIS LAP"),
                (45, "CarEvent", None, "Track", "CAR 18 (STR) - 5 SECOND TIME PENALTY - TRACK LIMITS"),
                (total_laps, "Flag", "CHEQUERED", "Track", "CHEQUERED FLAG"),
            ]
            for lap_ev, cat, flg, scp, msg in events:
                if lap_ev <= current_lap:
                    messages.append(
                        {
                            "date": f"2026-12-06T13:{min(lap_ev, 59):02d}:00Z",
                            "lap_number": lap_ev,
                            "category": cat,
                            "flag": flg,
                            "scope": scp,
                            "message": msg,
                        }
                    )

        if current_lap >= 45:
            penalties.append(
                {
                    "driver_number": 18,
                    "penalty_type": "5 Second Time Penalty",
                    "reason": "Exceeding Track Limits (4 strikes)",
                }
            )

        sc_status = "NONE"
        if current_lap in (15, 16):
            sc_status = "VIRTUAL_SAFETY_CAR"
        elif current_lap in (28, 29, 30):
            sc_status = "SAFETY_CAR"

        if sc_status == "VIRTUAL_SAFETY_CAR" and not any(
            "VSC" in m.get("message", "") or "VIRTUAL SAFETY CAR" in m.get("message", "")
            for m in messages
        ):
            messages.append(
                {
                    "date": datetime.now(timezone.utc).isoformat(),
                    "lap_number": current_lap,
                    "category": "SafetyCar",
                    "flag": "VSC",
                    "scope": "Track",
                    "message": "VIRTUAL SAFETY CAR DEPLOYED",
                }
            )
        elif sc_status == "SAFETY_CAR" and not any(
            "SAFETY CAR DEPLOYED" in m.get("message", "") for m in messages
        ):
            messages.append(
                {
                    "date": datetime.now(timezone.utc).isoformat(),
                    "lap_number": current_lap,
                    "category": "SafetyCar",
                    "flag": "SAFETY_CAR",
                    "scope": "Track",
                    "message": "SAFETY CAR DEPLOYED",
                }
            )

        drs_status = "DISABLED" if sc_status != "NONE" or current_lap < 2 else "ENABLED"

        return {
            "session_key": session_key,
            "safety_car_status": sc_status,
            "drs_status": drs_status,
            "messages": list(reversed(messages)),
            "penalties": penalties,
        }

    async def get_track_positions(
        self,
        session_key: int,
        timing_drivers: List[Dict[str, Any]],
        current_lap: int,
        phase_offset: float = 0.0,
    ) -> List[Dict[str, Any]]:
        """Compute normalized (0..1000) SVG track coordinates for each driver."""
        # Closed parametric circuit spline approximating a GP circuit loop
        track_markers: List[Dict[str, Any]] = []
        for idx, d in enumerate(timing_drivers):
            # Spread cars realistically by gap around the lap
            gap_raw = d.get("gap_to_leader", "0")
            try:
                gap_sec = 0.0 if gap_raw == "LEADER" else float(str(gap_raw).replace("+", ""))
            except ValueError:
                gap_sec = idx * 1.5

            lap_fraction = ((current_lap * 0.13 + phase_offset) - (gap_sec / 90.0)) % 1.0
            angle = lap_fraction * 2.0 * math.pi
            # Parametric figure-cornered track loop in normalized 1000x600 coordinate space
            x = 500 + 340 * math.cos(angle) + 55 * math.sin(2 * angle)
            y = 300 + 190 * math.sin(angle) + 35 * math.cos(3 * angle)
            track_markers.append(
                {
                    "driver_number": d["driver_number"],
                    "driver_code": d["driver_code"],
                    "position": d["position"],
                    "team_colour": d["team_colour"],
                    "x": round(x, 1),
                    "y": round(y, 1),
                    "progress": round(lap_fraction, 4),
                    "in_pit": d.get("in_pit", False),
                }
            )
        return track_markers

    async def get_team_radio(
        self, session_key: int, current_lap: int
    ) -> List[Dict[str, Any]]:
        """Return OpenF1 team radio clips or synchronized lap radio transcripts."""
        try:
            raw_radio = await self.openf1.get_team_radio(session_key=session_key)
            if raw_radio:
                return [
                    {
                        "driver_number": item.get("driver_number"),
                        "date": item.get("date"),
                        "recording_url": item.get("recording_url"),
                        "transcript": f"Car #{item.get('driver_number')} Pit Wall Radio",
                        "lap": current_lap,
                    }
                    for item in raw_radio[-12:]
                ]
        except Exception:
            pass

        sample_radios = [
            (3, 12, "ANT", "Box opposite Verstappen if gap stays under 1.8 seconds."),
            (15, 3, "VER", "Virtual Safety Car, delta positive. Tyre temps dropping."),
            (22, 16, "LEC", "Switch to Plan B, clean air pace is strong on the Hards."),
            (29, 4, "NOR", "Safety Car deployed — double stack confirmed if window opens."),
            (46, 12, "ANT", "Last 12 laps, push Mode 4, gap behind is holding at 2.4s."),
            (58, 12, "ANT", "YES! P1 — World Champions! What an incredible season from everyone!"),
        ]
        return [
            {
                "driver_number": dnum,
                "driver_code": code,
                "lap": lap,
                "date": f"2026-12-06T13:{min(lap, 59):02d}:15Z",
                "transcript": text,
                "recording_url": None,
            }
            for lap, dnum, code, text in reversed(sample_radios)
            if lap <= current_lap
        ]

    async def get_replay_frame(
        self, session_key: int, lap: int = 1, phase: float = 0.0
    ) -> Dict[str, Any]:
        """Return complete unified dashboard frame (Timing + TrackMap + Race Control + Radio)."""
        timing = await self.get_live_timing(session_key=session_key, simulated_lap=lap)
        race_control = await self.get_race_control(session_key=session_key, simulated_lap=lap)
        track_positions = await self.get_track_positions(
            session_key=session_key,
            timing_drivers=timing["drivers"],
            current_lap=timing["current_lap"],
            phase_offset=phase,
        )
        radio = await self.get_team_radio(session_key=session_key, current_lap=timing["current_lap"])
        return {
            "session_key": session_key,
            "session_name": timing["session_name"],
            "circuit_id": timing["circuit_id"],
            "current_lap": timing["current_lap"],
            "total_laps": timing["total_laps"],
            "status": timing["status"],
            "safety_car_status": race_control["safety_car_status"],
            "drs_status": race_control["drs_status"],
            "drivers": timing["drivers"],
            "track_positions": track_positions,
            "messages": race_control["messages"],
            "penalties": race_control["penalties"],
            "team_radio": radio,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

    @staticmethod
    def _team_hex(constructor_id: str) -> str:
        colors = {
            "mercedes": "27F4D2",
            "ferrari": "E8002D",
            "red_bull": "3671C6",
            "mclaren": "FF8000",
            "williams": "64C4FF",
            "aston_martin": "229971",
            "alpine": "0093CC",
            "rb": "6692FF",
            "haas": "B6BABD",
            "audi": "F50537",
            "cadillac": "D4AF37",
        }
        return colors.get(constructor_id.lower(), "FFFFFF")


replay_engine = ReplayEngine()
