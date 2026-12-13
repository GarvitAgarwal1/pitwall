"""Teams v1 endpoints: 2027 11-team grid + 1950–2026 historical constructors."""

from fastapi import APIRouter, HTTPException, Path

from app.repositories.teams_repo import teams_repo
from app.services.race_service import race_service

router = APIRouter(prefix="/teams", tags=["teams"])


@router.get("")
async def list_2027_teams():
    """Return all 11 constructors on the 2027 grid (Mercedes through Cadillac)."""
    teams = teams_repo.get_2027_teams()
    return {"season": 2027, "count": len(teams), "teams": teams}


@router.get("/history/{season}")
async def get_historical_teams(season: str = Path(...)):
    """Explore constructors for any historical season (1950–2027)."""
    year = race_service.validate_season(season)
    return await teams_repo.get_historical_constructors(year)


@router.get("/{team_id}/career")
async def get_team_career(team_id: str = Path(...)):
    """Fetch complete constructor F1 career dossier (titles, stats, history, drivers, photos)."""
    career = await teams_repo.get_team_career(team_id)
    if not career:
        raise HTTPException(status_code=404, detail="Constructor not found")
    return career


@router.get("/{team_id}")
async def get_team_detail(team_id: str = Path(...)):
    """Fetch constructor profile, chassis/PU specs, and driver pairing."""
    team = teams_repo.get_2027_team(team_id)
    if not team:
        raise HTTPException(status_code=404, detail="Constructor not found")
    return team
