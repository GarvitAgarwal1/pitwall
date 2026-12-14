"""PitWall FastAPI Application Main Entrypoint."""

import asyncio
from contextlib import asynccontextmanager
import logging
import os
import sys
from typing import AsyncGenerator
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.api.v1 import api_v1_router
from app.api.v1.endpoints.analytics import router as analytics_router
from app.api.v1.endpoints.calendar import router as calendar_router
from app.api.v1.endpoints.replay import router as replay_router
from app.api.v1.endpoints.teams import router as teams_router
from app.clients.jolpica import jolpica_client
from app.clients.openf1 import openf1_client
from app.clients.rss import rss_client
from app.core.config import settings
from app.core.database import init_db
from app.core.logging import RequestTimingMiddleware, configure_logging
from app.routers import (
    circuits_router,
    drivers_router,
    enrichment_router,
    live_router,
    news_router,
    races_router,
    standings_router,
    stats_router,
    strategy_router,
    telemetry_router,
)
from app.schemas.common import HealthResponse, RootResponse

configure_logging()
logger = logging.getLogger(__name__)


async def _warmup_hot_datasets() -> None:
    """Pre-warm core 2026/2027 datasets in background after startup without blocking traffic."""
    await asyncio.sleep(0.4)
    try:
        from app.repositories.race_repo import race_repo
        from app.repositories.standings_repo import standings_repo
        from app.services.analytics_service import analytics_service
        from app.services.session_analysis import get_season_sessions

        season_str = str(settings.CURRENT_SEASON)
        await asyncio.gather(
            standings_repo.get_driver_standings(season_str),
            standings_repo.get_constructor_standings(season_str),
            race_repo.get_schedule(season_str),
            race_repo.get_schedule(str(settings.UPCOMING_SEASON)),
            return_exceptions=True,
        )
        await asyncio.gather(
            analytics_service.get_teammate_h2h_grid(settings.CURRENT_SEASON),
            analytics_service.get_season_explorer(settings.CURRENT_SEASON),
            analytics_service.get_head_to_head(settings.CURRENT_SEASON, "antonelli", "russell"),
            get_season_sessions(settings.CURRENT_SEASON),
            rss_client.get_news(limit=30),
            return_exceptions=True,
        )
        logger.info("Background pre-warm completed for hot %s/%s datasets.", season_str, settings.UPCOMING_SEASON)
    except asyncio.CancelledError:
        raise
    except Exception as exc:
        logger.debug("Background pre-warm partial skip: %s", exc)


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    """Application lifespan manager: verify DB on startup and close HTTP clients on shutdown."""
    logger.info("Starting %s API service v%s...", settings.APP_NAME, settings.APP_VERSION)
    try:
        await init_db()
    except Exception as exc:
        logger.warning("Database startup warning: %s", exc)

    warmup_task = None
    if "pytest" not in sys.modules and not os.getenv("PYTEST_CURRENT_TEST") and settings.ENVIRONMENT != "test":
        warmup_task = asyncio.create_task(_warmup_hot_datasets())

    yield

    if warmup_task and not warmup_task.done():
        warmup_task.cancel()
        try:
            await warmup_task
        except asyncio.CancelledError:
            pass

    logger.info("Shutting down %s API service...", settings.APP_NAME)
    for client in (openf1_client, jolpica_client, rss_client):
        try:
            await client.close()
        except Exception:
            pass


app = FastAPI(
    title=f"{settings.APP_NAME} API",
    version=settings.APP_VERSION,
    description="Formula 1 Strategy, Multi-Era Analytics & Telemetry Platform REST API",
    lifespan=lifespan,
)

# Middleware
app.add_middleware(RequestTimingMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=500, compresslevel=5)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", response_model=RootResponse, tags=["system"])
async def root() -> RootResponse:
    """Service root welcome endpoint."""
    return RootResponse(message="Welcome to PitWall API", status="online", api_version="v1")


@app.get("/health", response_model=HealthResponse, tags=["system"])
async def health_check() -> HealthResponse:
    """Legacy root health check endpoint."""
    return HealthResponse(
        status="ok",
        app=settings.APP_NAME,
        version=settings.APP_VERSION,
        current_season=settings.CURRENT_SEASON,
        upcoming_season=settings.UPCOMING_SEASON,
    )


# API v1 routes
app.include_router(api_v1_router, prefix="/api/v1")

# Legacy /api router aliases
for router in (
    standings_router,
    races_router,
    telemetry_router,
    drivers_router,
    strategy_router,
    live_router,
    circuits_router,
    news_router,
    stats_router,
    enrichment_router,
    analytics_router,
    replay_router,
    teams_router,
    calendar_router,
):
    app.include_router(router, prefix="/api")
