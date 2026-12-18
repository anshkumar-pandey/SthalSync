"""API v1 router aggregation."""

from fastapi import APIRouter

from app.api.v1 import admin, auth, health, parking, permits, reports

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(auth.router)
api_v1_router.include_router(parking.router)
api_v1_router.include_router(reports.router)
api_v1_router.include_router(permits.router)
api_v1_router.include_router(admin.router)
