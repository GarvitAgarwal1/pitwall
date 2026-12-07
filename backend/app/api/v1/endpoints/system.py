"""System health and readiness endpoints for Pitwall API v1."""

from fastapi import APIRouter, HTTPException, status

from app.core.cache import cache
from app.core.config import settings
from app.core.database import check_db_health
from app.schemas.common import HealthResponse, ReadinessResponse

router = APIRouter(tags=["system"])


@router.get("/health", response_model=HealthResponse)
async def v1_health() -> HealthResponse:
    """Liveness probe returning version and active season configuration."""
    return HealthResponse(
        status="ok",
        app=settings.APP_NAME,
        version=settings.APP_VERSION,
        current_season=settings.CURRENT_SEASON,
        upcoming_season=settings.UPCOMING_SEASON,
    )


@router.get("/ready", response_model=ReadinessResponse)
async def v1_ready() -> ReadinessResponse:
    """Readiness probe verifying database and cache backend availability."""
    db_ok, db_backend = await check_db_health()
    if not db_ok:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database unavailable: {db_backend}",
        )
    return ReadinessResponse(
        status="ready",
        database_ok=db_ok,
        database_backend=db_backend,
        cache_backend=cache.backend_name,
    )
