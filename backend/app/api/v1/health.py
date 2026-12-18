"""Health and readiness endpoints."""

from fastapi import APIRouter

from app.core.config import get_settings
from app.schemas.common import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="Service and readiness check")
def health_check() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        city=settings.city_name,
        state=settings.city_state,
        country=settings.city_country,
        firebase_configured=settings.is_firebase_configured,
        database_configured=settings.is_database_configured,
    )
