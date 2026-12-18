"""Administrative analytics schemas."""

from typing import List

from pydantic import BaseModel

from app.models.enums import ParkingStatus


class ZoneUtilisationItem(BaseModel):
    location_id: str
    name: str
    ward_or_locality: str
    effective_status: ParkingStatus
    utilisation_percent: float
    confidence_score: float | None


class FreshnessMetrics(BaseModel):
    total_zones: int
    fresh_zones: int
    stale_or_unknown_zones: int


class AdminAnalyticsSummary(BaseModel):
    city: str = "Nagpur"
    total_locations: int
    verified_legal_locations: int
    open_reports_count: int
    freshness: FreshnessMetrics
    zone_utilisation: List[ZoneUtilisationItem]
