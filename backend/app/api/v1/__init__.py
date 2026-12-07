"""Pitwall API v1 router registry."""

from fastapi import APIRouter

from app.api.v1.endpoints.analytics import router as analytics_router
from app.api.v1.endpoints.calendar import router as calendar_router
from app.api.v1.endpoints.live import router as live_v1_router
from app.api.v1.endpoints.races import router as races_v1_router
from app.api.v1.endpoints.replay import router as replay_router
from app.api.v1.endpoints.standings import router as standings_v1_router
from app.api.v1.endpoints.system import router as system_router
from app.api.v1.endpoints.teams import router as teams_router
from app.routers import (
    circuits_router,
    drivers_router,
    enrichment_router,
    news_router,
    stats_router,
    strategy_router,
    telemetry_router,
)

api_v1_router = APIRouter()
api_v1_router.include_router(system_router)
api_v1_router.include_router(calendar_router)
api_v1_router.include_router(standings_v1_router)
api_v1_router.include_router(races_v1_router)
api_v1_router.include_router(teams_router)
api_v1_router.include_router(analytics_router)
api_v1_router.include_router(replay_router)
api_v1_router.include_router(live_v1_router)
api_v1_router.include_router(telemetry_router)
api_v1_router.include_router(drivers_router)
api_v1_router.include_router(strategy_router)
api_v1_router.include_router(circuits_router)
api_v1_router.include_router(news_router)
api_v1_router.include_router(stats_router)
api_v1_router.include_router(enrichment_router)
