"""Interpret and aggregate classifications for the standalone driver comparison."""

import math
import re
import unicodedata


_STATUS_CODES = {
    "r": "dnf", "dnf": "dnf", "retired": "dnf", "did not finish": "dnf",
    "dns": "dns", "did not start": "dns",
    "f": "dnq", "dnq": "dnq", "did not qualify": "dnq", "failed to qualify": "dnq",
    "dnpq": "dnpq", "did not pre qualify": "dnpq", "did not prequalify": "dnpq",
    "d": "dsq", "e": "dsq", "dsq": "dsq", "dq": "dsq", "ex": "dsq",
    "disqualified": "dsq", "excluded": "dsq",
    "w": "withdrawn", "wd": "withdrawn", "withdrawn": "withdrawn",
    "withdrew": "withdrawn", "did not participate": "withdrawn",
    "dnp": "withdrawn", "did not practice": "withdrawn", "did not practise": "withdrawn",
    "n": "nc", "nc": "nc", "unclassified": "nc", "not classified": "nc",
}
_NON_STARTERS = {"dns", "dnq", "dnpq", "withdrawn", "no_entry"}
_RECORDED_FAILURES = {"dnf", "dns", "dnq", "dnpq", "dsq", "withdrawn", "nc"}
SESSION_RESULTS = {
    "races": ("results", "Results", "race_state"),
    "quali": ("qualifying", "QualifyingResults", "quali_state"),
    "sprints": ("sprint", "SprintResults", "sprint_points"),
}


def positive_position(value):
    """Read a recorded position without inventing a rank for blanks or zero."""
    text = str(value).strip()
    return int(text) if text.isdigit() and int(text) > 0 else None


def race_classification(row):
    marker = str(row.get("positionText") or "").strip().lower()
    status = str(row.get("status") or "").strip().lower().replace("-", " ")
    state = _STATUS_CODES.get(status) or _STATUS_CODES.get(marker)
    if state:
        return None, state

    position = positive_position(marker) or positive_position(row.get("position"))
    completed = status in {"finished", "lapped", "classified"} or re.fullmatch(r"\+?\s*\d+\s+laps?", status)
    if position is not None and (completed or (not status and (not marker or marker.isdigit()))):
        return position, "classified"
    if status and not completed and status not in {"unknown", "no data", "n/a", "-"}:
        return None, "dnf"
    return None, "no_data"


def qualifying_classification(row, has_session_times):
    marker = str(row.get("positionText") or "").strip().lower()
    status = str(row.get("status") or "").strip().lower().replace("-", " ")
    state = _STATUS_CODES.get(status) or _STATUS_CODES.get(marker)
    if state:
        return None, state
    if status == "no time" or (
        has_session_times and not qualifying_time_recorded(row)
    ):
        return None, "no_time"
    position = positive_position(row.get("position"))
    return (position, "classified") if position is not None else (None, "no_data")


def qualifying_time_recorded(row):
    return any(
        re.fullmatch(r"(?:\d+:)?\d+\.\d+", str(row.get(segment) or "").strip())
        for segment in ("Q1", "Q2", "Q3")
    )


def started_race(row, state):
    if state in _NON_STARTERS:
        return False
    if state == "dsq" and str(row.get("laps")) == "0" and not positive_position(row.get("grid")):
        return False
    return state != "no_data" or positive_position(row.get("laps")) is not None


def duel_winner(first_position, second_position, first_state, second_state, *, race=False):
    if first_state == second_state == "classified":
        if first_position == second_position:
            return "tie"
        return "d1" if first_position < second_position else "d2"
    if race and first_state == "classified" and second_state in _RECORDED_FAILURES:
        return "d1"
    if race and second_state == "classified" and first_state in _RECORDED_FAILURES:
        return "d2"
    return None


def driver_key(value):
    plain = unicodedata.normalize("NFKD", str(value or "").casefold())
    return "".join(char for char in plain if char.isascii() and char.isalnum())


def resolve_driver(selection, roster):
    key = driver_key(selection)
    for identifiers in (
        lambda driver: [driver["driverId"]],
        lambda driver: [
            driver.get("code") or driver_key(driver.get("familyName"))[:3],
            f"{driver.get('givenName', '')} {driver.get('familyName', '')}",
        ],
        lambda driver: [driver.get("familyName")],
    ):
        matches = {
            driver["driverId"] for driver in roster
            if key and key in {driver_key(value) for value in identifiers(driver)}
        }
        if matches:
            if len(matches) > 1:
                raise ValueError(f'“{selection}” matches multiple drivers. Select a full driver name or ID.')
            return next(iter(matches))
    return None


class InvalidDriverComparison(ValueError):
    """The requested pair cannot be uniquely identified."""


def _points(value):
    try:
        points = float(value)
        return points if math.isfinite(points) else None
    except (TypeError, ValueError):
        return None


def _round_index(events):
    return {
        int(event["round"]): event for event in events
        if positive_position(event.get("round")) is not None
    }


def _has_complete_rows(event, field):
    return bool(event.get(field)) and not event.get("_partial_results")


def _driver_covered(event, field, driver_id):
    return _has_complete_rows(event, field) or driver_id in event.get("_confirmed_drivers", [])


def _driver_rows(event, field, driver_id):
    return [
        row for row in event.get(field, [])
        if driver_id and row.get("Driver", {}).get("driverId") == driver_id
    ]


def _race_for_driver(race, driver_id):
    if not driver_id:
        return None, None, "no_data"
    rows = _driver_rows(race, "Results", driver_id)
    if not rows:
        return None, None, "no_entry" if _driver_covered(race, "Results", driver_id) else "no_data"
    classified = [(row, *race_classification(row)) for row in rows]
    return min(classified, key=lambda result: (result[1] is None, result[1] or 0))


def _record_points(rows):
    # A historical driver could share cars. Distinct classified cars can have distinct points.
    records = {
        (row.get("number"), row.get("position"), row.get("positionText"), row.get("points"))
        for row in rows
    }
    points = [_points(record[-1]) for record in records]
    return sum(points) if all(value is not None for value in points) else None


def _average(values):
    return round(sum(values) / len(values), 2) if values else None


def missing_driver_sessions(season, comparison, bundle):
    """Yield only drivers and sessions whose selected results need another lookup."""
    rows = comparison["round_by_round"]
    official_driver_ids = {item["driver_id"] for item in bundle["std_drivers"]}
    seasons_with_session = {"races": True, "quali": season >= 1994, "sprints": season >= 2021}
    for prefix, driver in (("d1", comparison["driver1"]), ("d2", comparison["driver2"])):
        driver_id = driver["driver_id"]
        known = driver_id in official_driver_ids or any(
            row[f"{prefix}_race_state"] not in {"no_entry", "no_data"} for row in rows
        )
        if not known:
            continue
        for kind, (_, _, status_field) in SESSION_RESULTS.items():
            if not seasons_with_session[kind]:
                continue
            if kind == "sprints":
                missing = {row["round"] for row in rows if row["is_sprint"] and row[f"{prefix}_{status_field}"] is None}
            else:
                missing = {row["round"] for row in rows if row[f"{prefix}_{status_field}"] == "no_data"}
            if missing:
                yield kind, driver_id, missing


def merge_driver_session(bundle, kind, driver_id, missing, events):
    """Preserve known entries from the bulk feed and fill only the requested driver's gaps."""
    _, field, _ = SESSION_RESULTS[kind]
    existing = {number: dict(event) for number, event in _round_index(bundle[kind]).items()}
    recovered = _round_index(events)
    for number in missing:
        matching_event = recovered.get(number, {})
        event = existing.setdefault(number, {**matching_event, "round": number, field: [], "_partial_results": True})
        found = matching_event.get(field, [])
        if found:
            other_drivers = [row for row in event.get(field, []) if row.get("Driver", {}).get("driverId") != driver_id]
            event[field] = [*other_drivers, *found]
        event["_confirmed_drivers"] = [*event.get("_confirmed_drivers", []), driver_id]
    bundle[kind] = list(existing.values())


class DriverComparison:
    def __init__(self, requested, driver_id, standing):
        self.requested = requested
        self.driver_id = driver_id
        self.standing = standing or {}
        self.name = f"{self.standing.get('given_name', '')} {self.standing.get('family_name', '')}".strip()
        self.code = self.standing.get("driver_code")
        if self.code == (driver_id or "")[:3].upper() and self.standing.get("family_name"):
            self.code = driver_key(self.standing["family_name"])[:3].upper()
        self.constructor = self.standing.get("constructor_name")
        self.constructor_id = self.standing.get("constructor_id")
        self.starts = 0
        self.dnfs = 0
        self.race_wins = 0
        self.podiums = 0
        self.poles = 0
        self.fastest_laps = 0
        self.grids = []
        self.finishes = []
        self.gains = []
        self.round_points = []
        self.total = 0.0
        self.races_complete = True
        self.qualifying_complete = True
        self.laps_complete = True
        self.qualifying_wins = 0
        self.race_duel_wins = 0

    def record_race(self, row, position, state, grid, fastest_recorded):
        if state == "no_data":
            self.races_complete = False
        if row is None:
            return
        driver, constructor = row.get("Driver", {}), row.get("Constructor", {})
        if not self.name:
            self.name = f"{driver.get('givenName', '')} {driver.get('familyName', '')}".strip()
        if driver.get("code"):
            self.code = driver["code"]
        elif not self.code and driver.get("familyName"):
            self.code = driver_key(driver["familyName"])[:3].upper()
        if constructor.get("constructorId"):
            self.constructor_id = constructor["constructorId"]
            self.constructor = constructor.get("name") or self.constructor
        if started_race(row, state):
            self.starts += 1
            self.dnfs += int(state in {"dnf", "nc"})
            if grid is not None:
                self.grids.append(grid)
        classified_position = position
        if state == "dnf":
            classified_position = positive_position(row.get("positionText"))
        if classified_position is not None:
            self.race_wins += int(classified_position == 1)
            self.podiums += int(classified_position <= 3)
            self.finishes.append(classified_position)
            if grid is not None:
                self.gains.append(grid - classified_position)
        self.laps_complete = self.laps_complete and fastest_recorded
        self.fastest_laps += int(positive_position((row.get("FastestLap") or {}).get("rank")) == 1)
        return classified_position

    def finish(self, has_rounds):
        race_totals = has_rounds and self.races_complete
        return {
            "driver_id": self.driver_id or self.requested,
            "name": self.name or self.requested.replace("_", " ").title(),
            "code": self.code or self.requested[:3].upper(),
            "constructor": self.constructor or "Unknown",
            "constructor_id": self.constructor_id or "",
            "points": self.standing.get("points", self.total if race_totals else None),
            "gross_points": self.total if has_rounds else None,
            "wins": self.standing.get("wins", self.race_wins if race_totals else None),
            "podiums": self.podiums if race_totals else None,
            "poles": self.poles if has_rounds and self.qualifying_complete else None,
            "fastest_laps": self.fastest_laps if race_totals and self.laps_complete and self.starts else None,
            "best_finish": min(self.finishes, default=None) if race_totals else None,
            "dnfs": self.dnfs if race_totals else None,
            "starts": self.starts if race_totals else None,
            "reliability_pct": round(len(self.finishes) * 100 / self.starts, 1) if race_totals and self.starts else None,
            "avg_grid": _average(self.grids) if race_totals else None,
            "avg_finish": _average(self.finishes) if race_totals else None,
            "avg_positions_gained": _average(self.gains) if race_totals else None,
            "round_points": self.round_points,
        }


def build_driver_comparison(season, first, second, bundle):
    standings = {item["driver_id"]: item for item in bundle["std_drivers"]}
    races = _round_index(bundle["races"])
    qualifying = _round_index(bundle["quali"])
    sprints = _round_index(bundle["sprints"])
    schedule = _round_index(bundle.get("schedule", []))
    roster = [
        {
            "driverId": driver_id, "code": item.get("driver_code"),
            "familyName": item.get("family_name"), "givenName": item.get("given_name"),
        }
        for driver_id, item in standings.items()
    ]
    for events, field in ((races, "Results"), (qualifying, "QualifyingResults"), (sprints, "SprintResults")):
        roster.extend(
            row["Driver"] for event in events.values() for row in event.get(field, [])
            if row.get("Driver", {}).get("driverId")
        )

    try:
        first_id, second_id = (resolve_driver(driver, roster) for driver in (first, second))
    except ValueError as exc:
        raise InvalidDriverComparison(str(exc)) from exc
    if first_id and first_id == second_id:
        raise InvalidDriverComparison("Select two different drivers.")
    if roster and not all((first_id, second_id)) and races and not any(
        race.get("_partial_results") for race in races.values()
    ) and len(races) >= (bundle.get("standings_round") or len(schedule) or 1):
        raise InvalidDriverComparison("Select two drivers who appear in this season's records.")
    drivers = (
        DriverComparison(first, first_id, standings.get(first_id)),
        DriverComparison(second, second_id, standings.get(second_id)),
    )

    rounds = races.keys() | qualifying.keys() | sprints.keys()
    if rounds:
        rounds |= {number for number, event in schedule.items() if event.get("is_completed", True)}
        if not schedule and bundle.get("standings_round"):
            rounds |= set(range(1, bundle["standings_round"] + 1))
    use_grid = season < 1994
    round_by_round = []
    quali_ties = race_ties = 0
    for number in sorted(rounds):
        race = races.get(number, {})
        quali = qualifying.get(number, {})
        sprint = sprints.get(number, {})
        calendar_race = schedule.get(number, {})
        race_name = calendar_race.get("race_name") or race.get("raceName") or quali.get("raceName") or sprint.get("raceName") or f"Round {number}"
        has_sprint = bool(sprint or calendar_race.get("is_sprint") or calendar_race.get("sprint_date") or race.get("Sprint"))
        timed_quali = any(qualifying_time_recorded(row) for row in quali.get("QualifyingResults", []))
        fastest_recorded = any(
            positive_position((row.get("FastestLap") or {}).get("rank")) is not None
            for row in race.get("Results", [])
        )
        result = {
            "round": number, "race_name": race_name, "date": calendar_race.get("date") or race.get("date"),
            "is_sprint": has_sprint,
        }
        for prefix, driver in zip(("d1", "d2"), drivers):
            row, finish, race_state = _race_for_driver(race, driver.driver_id)
            grid = positive_position(row.get("grid")) if row is not None else None
            classified_position = driver.record_race(row, finish, race_state, grid, fastest_recorded)
            q_row = next(iter(_driver_rows(quali, "QualifyingResults", driver.driver_id)), None)
            if use_grid:
                q_position = grid if race_state not in _NON_STARTERS else None
                q_state = "classified" if q_position is not None else (
                    race_state if race_state in _NON_STARTERS else "no_data"
                )
            elif q_row is not None:
                q_position, q_state = qualifying_classification(q_row, timed_quali)
            else:
                q_position = None
                q_state = race_state if _driver_covered(quali, "QualifyingResults", driver.driver_id) and race_state in _NON_STARTERS else "no_data"
            driver.qualifying_complete &= q_state != "no_data"
            driver.poles += int(q_position == 1)

            sprint_rows = _driver_rows(sprint, "SprintResults", driver.driver_id)
            sprint_points = _record_points(sprint_rows) if sprint_rows or _driver_covered(sprint, "SprintResults", driver.driver_id) else (None if has_sprint else 0.0)
            gp_rows = _driver_rows(race, "Results", driver.driver_id)
            gp_points = _record_points(gp_rows) if gp_rows or race_state == "no_entry" else None
            points = round(gp_points + sprint_points, 1) if gp_points is not None and sprint_points is not None else None
            driver.total = round(driver.total + points, 1) if driver.total is not None and points is not None else None
            driver.round_points.append({"round": number, "race_name": race_name, "cumulative_points": driver.total})

            result.update({
                f"{prefix}_quali": q_position, f"{prefix}_quali_state": q_state,
                f"{prefix}_grid": grid, f"{prefix}_finish": finish,
                f"{prefix}_classified_position": classified_position,
                f"{prefix}_status": row.get("status") if row is not None else None,
                f"{prefix}_race_state": race_state,
                f"{prefix}_points": points, f"{prefix}_sprint_points": sprint_points,
                f"{prefix}_cumulative": driver.total,
            })

        q_winner = duel_winner(result["d1_quali"], result["d2_quali"], result["d1_quali_state"], result["d2_quali_state"])
        r_winner = duel_winner(result["d1_finish"], result["d2_finish"], result["d1_race_state"], result["d2_race_state"], race=True)
        for prefix, driver in zip(("d1", "d2"), drivers):
            driver.qualifying_wins += int(q_winner == prefix)
            driver.race_duel_wins += int(r_winner == prefix)
        quali_ties += int(q_winner == "tie")
        race_ties += int(r_winner == "tie")
        round_by_round.append({**result, "quali_winner": q_winner, "race_winner": r_winner})

    source = "jolpica" if rounds else ("snapshot" if any(driver.standing for driver in drivers) else "unavailable")
    driver1, driver2 = (driver.finish(bool(rounds)) for driver in drivers)
    incomplete = bool(rounds) and (
        (bundle.get("standings_round") or 0) > len(rounds)
        or any(not driver.races_complete or not driver.qualifying_complete or driver.total is None for driver in drivers)
    )
    scoring_note = None
    if any(result.get("gross_points") is not None and result["points"] != result["gross_points"] for result in (driver1, driver2)):
        scoring_note = "Season totals follow the official championship standings. The chart shows points earned in races and Sprints."

    return {
        "season": season, "data_source": source, "scoring_note": scoring_note,
        "coverage_note": "Some session records are unavailable. Duels use recorded results only." if incomplete else None,
        "qualifying_basis": "starting_grid" if use_grid else "qualifying",
        "driver1": driver1, "driver2": driver2,
        "qualifying_h2h": {driver.requested: driver.qualifying_wins for driver in drivers},
        "race_h2h": {driver.requested: driver.race_duel_wins for driver in drivers},
        "quali_ties": quali_ties, "race_ties": race_ties, "round_by_round": round_by_round,
    }
