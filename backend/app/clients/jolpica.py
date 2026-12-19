import asyncio
import logging
from typing import Any, Dict, List, Optional
import httpx

from app.cache import cache, DualModeCache
from app.config import settings
from app.rate_limiter import RateLimiter, jolpica_limiter

logger = logging.getLogger(__name__)


class JolpicaClient:
    """
    Async client for Jolpica Ergast F1 API (https://api.jolpi.ca/ergast/f1).
    Provides access to 1950-present historical F1 data, standings, results,
    circuits, and driver/constructor statistics with caching and rate limiting.
    """

    def __init__(
        self,
        base_url: Optional[str] = None,
        cache_client: Optional[DualModeCache] = None,
        timeout: float = 15.0,
        limiter: Optional[RateLimiter] = None,
    ) -> None:
        self.base_url = (base_url or settings.JOLPICA_BASE_URL).rstrip("/")
        self.cache = cache_client or cache
        self.timeout = timeout
        self.rate_limiter = limiter or jolpica_limiter
        self._client: Optional[httpx.AsyncClient] = None
        self._inflight: Dict[tuple, asyncio.Future] = {}

    async def _get_http_client(self) -> httpx.AsyncClient:
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(
                timeout=httpx.Timeout(self.timeout, connect=4.0),
                limits=httpx.Limits(max_keepalive_connections=20, max_connections=30),
                headers={"User-Agent": "PitWall/2.0 (Formula1-Strategy-Dashboard)"},
            )
        return self._client

    async def close(self) -> None:
        if self._client and not self._client.is_closed:
            await self._client.aclose()
            self._client = None

    async def __aenter__(self) -> "JolpicaClient":
        await self._get_http_client()
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb) -> None:
        await self.close()

    async def _request(
        self,
        path: str,
        params: Optional[Dict[str, Any]] = None,
        ttl: int = 86400,
    ) -> Dict[str, Any]:
        """Make an async GET request with dual-mode caching and error resilience."""
        clean_params = {k: v for k, v in (params or {}).items() if v is not None}
        sorted_params = tuple(sorted(clean_params.items()))
        cache_key = f"jolpica:{path}:{sorted_params}"

        # 1. Check Cache
        cached = await self.cache.get(cache_key)
        if cached is not None:
            if isinstance(cached, dict):
                return cached
            return {}

        # 2. Single-flight coalesce identical concurrent requests
        loop = asyncio.get_running_loop()
        flight_key = (id(loop), cache_key)
        inflight = self._inflight.get(flight_key)
        if inflight is not None and not inflight.done():
            return await asyncio.shield(inflight)

        fut: asyncio.Future = loop.create_future()
        self._inflight[flight_key] = fut
        try:
            result = await self._perform_request(path, clean_params, cache_key, ttl)
            if not fut.done():
                fut.set_result(result)
            return result
        except asyncio.CancelledError:
            fut.cancel()
            raise
        except BaseException as exc:
            if not fut.done():
                fut.set_exception(exc)
                fut.exception()
            raise
        finally:
            self._inflight.pop(flight_key, None)

    async def _perform_request(
        self,
        path: str,
        clean_params: Dict[str, Any],
        cache_key: str,
        ttl: int,
    ) -> Dict[str, Any]:
        # Perform Rate-Limited Request with 429 Backoff Retry
        client = await self._get_http_client()
        clean_path = path.lstrip("/")
        if not clean_path.endswith(".json"):
            clean_path = f"{clean_path}.json"
        url = f"{self.base_url}/{clean_path}"

        try:
            await self.rate_limiter.acquire()
            response = await client.get(url, params=clean_params)
            if response.status_code == 429:
                retry_hdr = response.headers.get("Retry-After")
                try:
                    wait_s = float(retry_hdr) if retry_hdr else 0.8
                except (TypeError, ValueError):
                    wait_s = 0.8
                # Retry only short burst limits; degrade fast on longer cooldowns
                if wait_s <= 2.0:
                    await asyncio.sleep(wait_s)
                    await self.rate_limiter.acquire()
                    response = await client.get(url, params=clean_params)

            if response is None:
                return {}
            if response.status_code == 404:
                logger.debug(f"Jolpica 404 for {url}")
                return {}

            response.raise_for_status()
            data = response.json()
            mr_data = data.get("MRData", {})
            if isinstance(mr_data, dict):
                await self.cache.set(cache_key, mr_data, ttl=ttl)
                return mr_data

            return {}
        except httpx.HTTPStatusError as exc:
            logger.warning(
                f"Jolpica HTTP {exc.response.status_code} error fetching {url}: {exc}"
            )
            return {}
        except (httpx.RequestError, httpx.TimeoutException) as exc:
            logger.warning(f"Jolpica network error fetching {url}: {exc}")
            return {}
        except Exception as exc:
            logger.warning(f"Jolpica unexpected error fetching {url}: {exc}")
            return {}

    # ------------------ Standings & Schedule ------------------

    async def get_driver_standings(self, season: str = "current") -> Dict[str, Any]:
        """Fetch driver championship standings for a season."""
        path = f"{season}/driverStandings"
        ttl = 3600 if season == "current" else 86400
        data = await self._request(path, ttl=ttl)
        table = data.get("StandingsTable", {})
        lists = table.get("StandingsLists", [])
        if not lists or not lists[0].get("DriverStandings"):
            return data
        first = lists[0]
        drivers = first["DriverStandings"]
        try:
            total = int(data.get("total", len(drivers)))
        except (TypeError, ValueError):
            return data
        if total <= len(drivers):
            return data

        more = await self._request(path, params={"limit": 100, "offset": len(drivers)}, ttl=ttl)
        extra = more.get("StandingsTable", {}).get("StandingsLists", [])
        if not extra or (extra[0].get("season"), extra[0].get("round")) != (first.get("season"), first.get("round")):
            return data
        merged = {
            row.get("Driver", {}).get("driverId") or row.get("position"): row
            for row in (*drivers, *extra[0].get("DriverStandings", []))
        }
        full = {**first, "DriverStandings": list(merged.values())}
        return {**data, "StandingsTable": {**table, "StandingsLists": [full, *lists[1:]]}}

    async def get_constructor_standings(self, season: str = "current") -> Dict[str, Any]:
        """Fetch constructor championship standings for a season."""
        path = f"{season}/constructorStandings"
        ttl = 3600 if season == "current" else 86400
        return await self._request(path, ttl=ttl)

    async def get_race_schedule(self, season: str = "current") -> List[Dict[str, Any]]:
        """Fetch race calendar for a season."""
        path = f"{season}"
        ttl = 3600 if season == "current" else 86400
        data = await self._request(path, ttl=ttl)
        race_table = data.get("RaceTable", {})
        return race_table.get("Races", [])

    # ------------------ Race Results & Qualifying ------------------

    async def get_race_results(self, season: str, round_num: int) -> Dict[str, Any]:
        """Fetch classification results for a specific grand prix round."""
        path = f"{season}/{round_num}/results"
        return await self._request(path, ttl=86400)

    async def get_qualifying_results(self, season: str, round_num: int) -> Dict[str, Any]:
        """Fetch qualifying results (Q1, Q2, Q3) for a grand prix."""
        path = f"{season}/{round_num}/qualifying"
        return await self._request(path, ttl=86400)

    async def get_sprint_results(self, season: str, round_num: int) -> Dict[str, Any]:
        """Fetch sprint classification results for a grand prix round."""
        path = f"{season}/{round_num}/sprint"
        return await self._request(path, ttl=86400)

    async def _fetch_paginated_races(
        self,
        path: str,
        row_key: str,
        max_rows: int = 1000,
        ttl: int = 86400,
    ) -> List[Dict[str, Any]]:
        """Fetch and merge paginated RaceTable endpoints in parallel chunks with single-flight coalescing."""
        agg_key = f"jolpica:paged:v3:{path}:{row_key}:{max_rows}"
        cached = await self.cache.get(agg_key)
        if isinstance(cached, list) and cached:
            return cached

        loop = asyncio.get_running_loop()
        flight_key = (id(loop), f"paged:{agg_key}")
        inflight = self._inflight.get(flight_key)
        if inflight is not None and not inflight.done():
            return await asyncio.shield(inflight)

        fut: asyncio.Future = loop.create_future()
        self._inflight[flight_key] = fut
        try:
            result = await self._perform_paginated_fetch(path, row_key, agg_key, max_rows, ttl)
            if not fut.done():
                fut.set_result(result)
            return result
        except BaseException as exc:
            if not fut.done():
                fut.set_exception(exc)
            raise
        finally:
            self._inflight.pop(flight_key, None)

    async def _perform_paginated_fetch(
        self,
        path: str,
        row_key: str,
        agg_key: str,
        max_rows: int,
        ttl: int,
    ) -> List[Dict[str, Any]]:
        page_size = min(100, max(1, max_rows))
        first_mr = await self._request(path, params={"limit": page_size, "offset": 0}, ttl=ttl)
        if not first_mr:
            return []

        first_races = first_mr.get("RaceTable", {}).get("Races", [])
        if not first_races:
            return []

        try:
            expected_total = int(first_mr.get("total", 0) or 0)
        except (TypeError, ValueError):
            expected_total = 0

        pages: List[tuple[int, Optional[Dict[str, Any]]]] = [(0, first_mr)]
        incomplete = False

        target_cap = min(expected_total, max_rows) if expected_total > 0 else 0
        if target_cap > page_size:
            offsets = list(range(page_size, target_cap, page_size))
            sem = asyncio.Semaphore(3)

            async def _fetch_page(off: int) -> tuple[int, Optional[Dict[str, Any]]]:
                async with sem:
                    mr = await self._request(path, params={"limit": page_size, "offset": off}, ttl=ttl)
                    return off, mr

            extra_pages = await asyncio.gather(*(_fetch_page(off) for off in offsets))
            pages.extend(sorted(extra_pages, key=lambda item: item[0]))

        merged_by_round: Dict[tuple, Dict[str, Any]] = {}
        partial_rounds = set()
        last_key = None
        gap = False
        for off, mr_data in pages:
            races = (mr_data or {}).get("RaceTable", {}).get("Races", [])
            if not races:
                if expected_total > off:
                    incomplete = True
                    gap = True
                    if last_key is not None:
                        partial_rounds.add(last_key)
                continue
            for race in races:
                r_key = (str(race.get("season", "")), str(race.get("round", "")))
                if gap:
                    partial_rounds.add(r_key)
                    gap = False
                rows = race.get(row_key, []) or []
                if r_key not in merged_by_round:
                    entry = dict(race)
                    entry[row_key] = list(rows)
                    merged_by_round[r_key] = entry
                else:
                    merged_by_round[r_key][row_key].extend(rows)
                last_key = r_key

        if last_key is not None and expected_total > max_rows:
            partial_rounds.add(last_key)
            incomplete = True
        for r_key in partial_rounds:
            merged_by_round[r_key]["_partial_results"] = True

        def _round_sort(item: Dict[str, Any]) -> int:
            try:
                return int(item.get("round", 0))
            except (TypeError, ValueError):
                return 0

        merged_list = sorted(merged_by_round.values(), key=_round_sort)
        if merged_list and not incomplete:
            await self.cache.set(agg_key, merged_list, ttl=ttl)
        return merged_list

    async def get_season_results(self, season: str, limit: int = 800) -> List[Dict[str, Any]]:
        """Fetch all race results across an entire season for analytics progression curves."""
        max_rows = max(limit, 800) if limit >= 100 else max(1, limit)
        return await self._fetch_paginated_races(
            f"{season}/results", row_key="Results", max_rows=max_rows, ttl=86400
        )

    async def get_season_position_results(
        self, season: str, position: int = 1, limit: int = 100
    ) -> List[Dict[str, Any]]:
        """Fetch finishing position results (e.g. P1, P2, P3) across all rounds of a season."""
        # A complete season already fetched for Compare also contains the podiums.
        bulk = await self.cache.get(f"jolpica:paged:v3:{season}/results:Results:800")
        if bulk and len(bulk) <= limit:
            selected = [
                {**race, "Results": [r for r in race.get("Results", []) if str(r.get("position")) == str(position)]}
                for race in bulk
            ]
            if all(r["Results"] and not r.get("_partial_results") for r in selected):
                return selected
        path = f"{season}/results/{position}"
        data = await self._request(path, params={"limit": limit}, ttl=86400)
        return data.get("RaceTable", {}).get("Races", [])

    async def get_season_qualifying(self, season: str, limit: int = 800) -> List[Dict[str, Any]]:
        """Fetch all qualifying results across a season for H2H analytics."""
        max_rows = max(limit, 800) if limit >= 100 else max(1, limit)
        return await self._fetch_paginated_races(
            f"{season}/qualifying", row_key="QualifyingResults", max_rows=max_rows, ttl=86400
        )

    async def get_season_sprints(self, season: str, limit: int = 800) -> List[Dict[str, Any]]:
        """Fetch all Sprint classification results across a season (2021+)."""
        max_rows = max(limit, 800) if limit >= 100 else max(1, limit)
        return await self._fetch_paginated_races(
            f"{season}/sprint", row_key="SprintResults", max_rows=max_rows, ttl=86400
        )

    async def get_driver_season_results(
        self, season: str, driver_id: str, session: str, row_key: str,
    ) -> Optional[List[Dict[str, Any]]]:
        """Read a small, driver-filtered classification when a season page is incomplete."""
        response = await self._request(f"{season}/drivers/{driver_id}/{session}", params={"limit": 100})
        events = response.get("RaceTable", {}).get("Races")
        if not isinstance(events, list):
            return None
        rows = [row for event in events for row in event.get(row_key, [])]
        try:
            total = int(response.get("total", -1))
        except (TypeError, ValueError):
            return None
        if total != len(rows) or any(row.get("Driver", {}).get("driverId") != driver_id for row in rows):
            return None
        return events

    async def get_laps(
        self,
        season: str,
        round_num: int,
        lap_num: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """Fetch lap timing from Jolpica."""
        path = (
            f"{season}/{round_num}/laps/{lap_num}"
            if lap_num
            else f"{season}/{round_num}/laps"
        )
        data = await self._request(path, params={"limit": 100}, ttl=86400)
        race_table = data.get("RaceTable", {})
        races = race_table.get("Races", [])
        if races:
            return races[0].get("Laps", [])
        return []

    async def get_pitstops(self, season: str, round_num: int) -> List[Dict[str, Any]]:
        """Fetch pit stop timings for a grand prix."""
        path = f"{season}/{round_num}/pitstops"
        data = await self._request(path, params={"limit": 100}, ttl=86400)
        race_table = data.get("RaceTable", {})
        races = race_table.get("Races", [])
        if races:
            return races[0].get("PitStops", [])
        return []

    # ------------------ Circuits ------------------

    async def get_all_circuits(
        self,
        limit: int = 100,
        offset: int = 0,
    ) -> List[Dict[str, Any]]:
        """Fetch list of all F1 circuits."""
        path = "circuits"
        data = await self._request(
            path, params={"limit": limit, "offset": offset}, ttl=86400
        )
        circuit_table = data.get("CircuitTable", {})
        return circuit_table.get("Circuits", [])

    async def get_circuit(self, circuit_id: str) -> Dict[str, Any]:
        """Fetch info for a specific circuit."""
        path = f"circuits/{circuit_id}"
        data = await self._request(path, ttl=86400)
        circuit_table = data.get("CircuitTable", {})
        circuits = circuit_table.get("Circuits", [])
        return circuits[0] if circuits else {}

    async def get_circuit_history(self, circuit_id: str) -> Dict[str, Any]:
        """
        Fetch circuit historical winners and pole sitters concurrently.
        Queries /circuits/{id}/results/1.json and /circuits/{id}/qualifying/1.json.
        """
        wins_data, poles_data = await asyncio.gather(
            self._request(f"circuits/{circuit_id}/results/1", params={"limit": 100}, ttl=86400),
            self._request(f"circuits/{circuit_id}/qualifying/1", params={"limit": 100}, ttl=86400),
        )

        winners_races = wins_data.get("RaceTable", {}).get("Races", [])
        poles_races = poles_data.get("RaceTable", {}).get("Races", [])

        return {
            "circuit_id": circuit_id,
            "winners": winners_races,
            "poles": poles_races,
        }

    # ------------------ Driver Career & Records ------------------

    async def get_driver(self, driver_id: str) -> Dict[str, Any]:
        """Fetch driver biographical information."""
        path = f"drivers/{driver_id}"
        data = await self._request(path, ttl=86400)
        driver_table = data.get("DriverTable", {})
        drivers = driver_table.get("Drivers", [])
        return drivers[0] if drivers else {}

    async def get_driver_career(self, driver_id: str) -> Dict[str, Any]:
        """
        Fetch driver career statistics: biography, standings history, wins, poles.
        """
        bio = await self.get_driver(driver_id)
        standings_data = await self._request(
            f"drivers/{driver_id}/driverStandings", ttl=86400
        )
        wins_data = await self._request(
            f"drivers/{driver_id}/results/1", params={"limit": 100}, ttl=86400
        )
        poles_data = await self._request(
            f"drivers/{driver_id}/qualifying/1", params={"limit": 100}, ttl=86400
        )
        results_data = await self._request(
            f"drivers/{driver_id}/results", params={"limit": 100}, ttl=86400
        )

        standings_lists = standings_data.get("StandingsTable", {}).get(
            "StandingsLists", []
        )
        wins_races = wins_data.get("RaceTable", {}).get("Races", [])
        poles_races = poles_data.get("RaceTable", {}).get("Races", [])
        total_races_str = results_data.get("total", "0")

        return {
            "driver": bio,
            "standings_lists": standings_lists,
            "wins": wins_races,
            "poles": poles_races,
            "total_races": int(total_races_str) if total_races_str.isdigit() else len(results_data.get("RaceTable", {}).get("Races", [])),
            "recent_results": results_data.get("RaceTable", {}).get("Races", []),
        }

    async def get_all_drivers(
        self,
        limit: int = 100,
        offset: int = 0,
    ) -> List[Dict[str, Any]]:
        """Fetch historical drivers list."""
        path = "drivers"
        data = await self._request(
            path, params={"limit": limit, "offset": offset}, ttl=86400
        )
        return data.get("DriverTable", {}).get("Drivers", [])

    async def get_all_constructors(
        self,
        limit: int = 100,
        offset: int = 0,
    ) -> List[Dict[str, Any]]:
        """Fetch historical constructors list."""
        path = "constructors"
        data = await self._request(
            path, params={"limit": limit, "offset": offset}, ttl=86400
        )
        return data.get("ConstructorTable", {}).get("Constructors", [])

    async def get_constructor_drivers(
        self, constructor_id: str, limit: int = 120
    ) -> List[Dict[str, Any]]:
        """Fetch all Formula 1 drivers who raced for a constructor."""
        data = await self._request(
            f"constructors/{constructor_id}/drivers", params={"limit": limit}, ttl=86400
        )
        return data.get("DriverTable", {}).get("Drivers", [])

    async def get_constructor_wins(
        self, constructor_id: str, limit: int = 12
    ) -> Dict[str, Any]:
        """Fetch constructor's Grand Prix victories (race list and total count)."""
        data = await self._request(
            f"constructors/{constructor_id}/results/1",
            params={"limit": limit},
            ttl=86400,
        )
        total_raw = str(data.get("total", "0"))
        races = data.get("RaceTable", {}).get("Races", [])
        return {
            "total": int(total_raw) if total_raw.isdigit() else len(races),
            "races": races,
        }


# Singleton Jolpica client instance
jolpica_client = JolpicaClient()
