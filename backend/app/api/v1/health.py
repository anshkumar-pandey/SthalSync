"""Health and readiness endpoints."""

from typing import Optional

from fastapi import APIRouter

from app.core.config import get_settings
from app.db.session import check_database_connectivity
from app.schemas.common import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="Service and readiness check")
def health_check() -> HealthResponse:
    settings = get_settings()
    database_reachable: Optional[bool] = None
    database_error_code: Optional[str] = None
    status = "ok"

    if settings.is_database_configured:
        database_reachable, database_error_code = check_database_connectivity()
        if not database_reachable:
            status = "degraded"

    return HealthResponse(
        status=status,
        service=settings.app_name,
        version=settings.app_version,
        city=settings.city_name,
        state=settings.city_state,
        country=settings.city_country,
        firebase_configured=settings.is_firebase_configured,
        database_configured=settings.is_database_configured,
        database_reachable=database_reachable,
        database_error_code=database_error_code,
    )
