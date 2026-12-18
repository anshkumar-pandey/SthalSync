"""Parking location, space, and observation schemas constrained to Nagpur, Maharashtra."""

from datetime import datetime
from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.constants import (
    NAGPUR_MAX_LAT,
    NAGPUR_MAX_LNG,
    NAGPUR_MIN_LAT,
    NAGPUR_MIN_LNG,
)
from app.models.enums import (
    LegalVerificationStatus,
    ParkingCategory,
    ParkingStatus,
    VehicleType,
)


def _validate_nagpur_lat(lat: float) -> float:
    if not (NAGPUR_MIN_LAT <= lat <= NAGPUR_MAX_LAT):
        raise ValueError(
            f"Latitude {lat} is outside Nagpur municipal bounds ({NAGPUR_MIN_LAT}..{NAGPUR_MAX_LAT})."
        )
    return lat


def _validate_nagpur_lng(lng: float) -> float:
    if not (NAGPUR_MIN_LNG <= lng <= NAGPUR_MAX_LNG):
        raise ValueError(
            f"Longitude {lng} is outside Nagpur municipal bounds ({NAGPUR_MIN_LNG}..{NAGPUR_MAX_LNG})."
        )
    return lng


class ParkingSpaceOut(BaseModel):
    id: UUID
    space_code: str
    vehicle_type: VehicleType
    total_slots: int
    available_slots: Optional[int] = None
    effective_status: ParkingStatus
    confidence_score: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    last_observed_at: Optional[datetime] = None
    observation_expires_at: Optional[datetime] = None


class ParkingLocationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    slug: str = Field(min_length=3, max_length=80, pattern=r"^[a-z0-9-]+$")
    name: str = Field(min_length=3, max_length=160)
    city: str = Field(default="Nagpur")
    state: str = Field(default="Maharashtra")
    ward_or_locality: str = Field(min_length=2, max_length=120)
    address: str = Field(min_length=5, max_length=300)
    postal_code: str = Field(pattern=r"^440\d{3}$")
    category: ParkingCategory
    latitude: float
    longitude: float
    is_covered: bool = False
    operating_hours: Optional[str] = Field(default=None, max_length=120)
    restrictions_summary: Optional[str] = Field(default=None, max_length=500)
    authority_name: Optional[str] = Field(default=None, max_length=160)
    authority_reference: Optional[str] = Field(default=None, max_length=120)

    @field_validator("city")
    @classmethod
    def check_city_nagpur(cls, value: str) -> str:
        if value.strip().lower() != "nagpur":
            raise ValueError("SthalSync strictly supports Nagpur, Maharashtra, India.")
        return "Nagpur"

    @field_validator("latitude")
    @classmethod
    def check_lat(cls, value: float) -> float:
        return _validate_nagpur_lat(value)

    @field_validator("longitude")
    @classmethod
    def check_lng(cls, value: float) -> float:
        return _validate_nagpur_lng(value)


class ParkingLocationOut(BaseModel):
    id: UUID
    slug: str
    name: str
    city: str
    state: str
    ward_or_locality: str
    address: str
    postal_code: str
    category: ParkingCategory
    latitude: float
    longitude: float
    legal_verification_status: LegalVerificationStatus
    authority_name: Optional[str] = None
    is_covered: bool
    operating_hours: Optional[str] = None
    restrictions_summary: Optional[str] = None
    effective_status: ParkingStatus
    confidence_score: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    is_stale: bool
    last_observed_at: Optional[datetime] = None
    observation_expires_at: Optional[datetime] = None
    spaces: List[ParkingSpaceOut] = Field(default_factory=list)


class ObservationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    space_id: Optional[UUID] = None
    observed_status: ParkingStatus
    available_slots_count: Optional[int] = Field(default=None, ge=0)
    confidence_score: float = Field(ge=0.0, le=1.0)
    source_type: str = Field(pattern=r"^(GOV_WARDEN|ADMIN_MANUAL|AUTHORIZED_SENSOR)$")
    ttl_seconds: int = Field(default=900, ge=60, le=86400)
    notes: Optional[str] = Field(default=None, max_length=500)


class ObservationOut(BaseModel):
    id: UUID
    location_id: UUID
    space_id: Optional[UUID] = None
    recorded_status: ParkingStatus
    effective_status: ParkingStatus
    available_slots_count: Optional[int] = None
    confidence_score: float = Field(ge=0.0, le=1.0)
    source_type: str
    observed_at: datetime
    expires_at: datetime
    is_stale: bool
