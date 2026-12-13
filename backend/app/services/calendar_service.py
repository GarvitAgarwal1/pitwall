"""Calendar Service: 2027 Pre-Season + 24-Round Calendar, Historical 1950–2026 Schedules & .ics Export."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List

from app.core.config import settings
from app.repositories.race_repo import race_repo
from app.repositories.season_data_repo import load_season_2026, load_season_2027


class CalendarService:
    """Provides season calendars (1950–2027), off-season countdown metadata, and .ics export."""

    async def get_calendar(self, season: str) -> Dict[str, Any]:
        year = settings.CURRENT_SEASON if season == "current" else int(season)
        races = await race_repo.get_schedule(str(year))

        if year == 2027:
            seed = load_season_2027()
            return {
                "season": 2027,
                "status": seed.get("status", "PRE_SEASON"),
                "pre_season_testing": seed.get("pre_season_testing"),
                "total_rounds": len(races),
                "races": races,
            }

        if year == 2026:
            s26 = load_season_2026()
            return {
                "season": 2026,
                "status": "COMPLETED",
                "pre_season_testing": None,
                "total_rounds": len(races),
                "wdc_champion": s26.get("wdc_champion"),
                "wcc_champion": s26.get("wcc_champion"),
                "races": races,
            }

        return {
            "season": year,
            "status": "COMPLETED",
            "pre_season_testing": None,
            "total_rounds": len(races),
            "races": races,
        }

    def generate_2027_ics(self) -> str:
        """Generate RFC-5545 compliant .ics calendar export for 2027 Testing + 24 Grands Prix."""
        seed = load_season_2027()
        lines: List[str] = [
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "PRODID:-//Pitwall F1 Analytics//2027 Calendar//EN",
            "CALSCALE:GREGORIAN",
            "METHOD:PUBLISH",
            "X-WR-CALNAME:Pitwall 2027 Motorsport Calendar",
            "X-WR-TIMEZONE:UTC",
        ]

        testing = seed.get("pre_season_testing")
        if testing:
            for s in testing.get("sessions", []):
                dt_start = self._fmt_ics_dt(s["start_utc"])
                dt_end = self._fmt_ics_dt(s["end_utc"])
                lines.extend(
                    [
                        "BEGIN:VEVENT",
                        f"UID:pitwall-2027-testing-day-{s['day']}@pitwall.app",
                        f"DTSTAMP:{datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')}",
                        f"DTSTART:{dt_start}",
                        f"DTEND:{dt_end}",
                        f"SUMMARY:2027 Pre-Season {s['name']} - Bahrain",
                        f"LOCATION:{testing.get('circuit_name')}, {testing.get('country')}",
                        "DESCRIPTION:Official 2027 Pre-Season Testing at Bahrain International Circuit (via Pitwall).",
                        "END:VEVENT",
                    ]
                )

        for r in seed.get("races", []):
            sprint_tag = " [SPRINT WEEKEND]" if r.get("is_sprint") else ""
            sessions = r.get("sessions") or []
            timetable_summary = "; ".join(
                f"{s['short']}: {s['start_utc']}" for s in sessions
            )
            race_sessions = [s for s in sessions if s.get("id") in ("sprint", "qualifying", "race")]
            if not race_sessions:
                date_str = r.get("date", "2027-03-14")
                time_str = r.get("time", "14:00:00Z")
                race_sessions = [
                    {
                        "id": "race",
                        "name": "Grand Prix",
                        "start_utc": f"{date_str}T{time_str}",
                        "duration_min": 120,
                    }
                ]

            for s in race_sessions:
                dt_start_obj = datetime.fromisoformat(s["start_utc"].replace("Z", "+00:00"))
                dt_end_obj = dt_start_obj + timedelta(minutes=int(s.get("duration_min", 120)))
                label = f"{r['race_name']} — {s['name']}" if s["id"] != "race" else f"{r['race_name']}{sprint_tag}"
                lines.extend(
                    [
                        "BEGIN:VEVENT",
                        f"UID:pitwall-2027-round-{r['round']}-{s['id']}@pitwall.app",
                        f"DTSTAMP:{datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')}",
                        f"DTSTART:{dt_start_obj.strftime('%Y%m%dT%H%M%SZ')}",
                        f"DTEND:{dt_end_obj.strftime('%Y%m%dT%H%M%SZ')}",
                        f"SUMMARY:R{r['round']:02d} {label}",
                        f"LOCATION:{r.get('circuit_name')}, {r.get('locality')}, {r.get('country')}",
                        f"DESCRIPTION:Pitwall 2027 Round {r['round']} ({s['name']}). {timetable_summary}",
                        "END:VEVENT",
                    ]
                )

        lines.append("END:VCALENDAR")
        return "\r\n".join(lines) + "\r\n"

    @staticmethod
    def _fmt_ics_dt(iso_str: str) -> str:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        return dt.strftime("%Y%m%dT%H%M%SZ")


calendar_service = CalendarService()
