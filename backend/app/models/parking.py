"""Nagpur parking locations, individual spaces, and timestamped availability observations."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from geoalchemy2 import Geography
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    Enum as SAEnum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.constants import (
    NAGPUR_MAX_LAT,
    NAGPUR_MAX_LNG,
    NAGPUR_MIN_LAT,
    NAGPUR_MIN_LNG,
)
from app.db.base import Base
from app.models.enums import (
    LegalVerificationStatus,
    ParkingCategory,
    ParkingStatus,
    VehicleType,
)


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class ParkingLocation(Base):
    """Nagpur parking zone/facility with PostGIS spatial support and separate confidence."""

    __tablename__ = "parking_locations"
    __table_args__ = (
        CheckConstraint("city = 'Nagpur'", name="ck_parking_location_city_nagpur"),
        CheckConstraint(
            f"latitude >= {NAGPUR_MIN_LAT} AND latitude <= {NAGPUR_MAX_LAT}",
            name="ck_parking_location_nagpur_lat",
        ),
        CheckConstraint(
            f"longitude >= {NAGPUR_MIN_LNG} AND longitude <= {NAGPUR_MAX_LNG}",
            name="ck_parking_location_nagpur_lng",
        ),
        CheckConstraint(
            "confidence_score IS NULL OR (confidence_score >= 0.0 AND confidence_score <= 1.0)",
            name="ck_parking_location_confidence_range",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    slug: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False)
    city: Mapped[str] = mapped_column(String(64), nullable=False, default="Nagpur")
    state: Mapped[str] = mapped_column(String(64), nullable=False, default="Maharashtra")
    ward_or_locality: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    address: Mapped[str] = mapped_column(String(300), nullable=False)
    postal_code: Mapped[str] = mapped_column(String(10), nullable=False)
    category: Mapped[ParkingCategory] = mapped_column(
        SAEnum(ParkingCategory, name="parking_category_enum"),
        nullable=False,
    )
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    coordinates: Mapped[object] = mapped_column(
        Geography(geometry_type="POINT", srid=4326), nullable=False
    )
    boundary: Mapped[Optional[object]] = mapped_column(
        Geography(geometry_type="POLYGON", srid=4326), nullable=True
    )

    legal_verification_status: Mapped[LegalVerificationStatus] = mapped_column(
        SAEnum(LegalVerificationStatus, name="legal_verification_status_enum"),
        nullable=False,
        default=LegalVerificationStatus.UNVERIFIED,
    )
    authority_name: Mapped[Optional[str]] = mapped_column(String(160), nullable=True)
    authority_reference: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    is_covered: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    operating_hours: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    restrictions_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    current_status: Mapped[ParkingStatus] = mapped_column(
        SAEnum(ParkingStatus, name="parking_status_enum"),
        nullable=False,
        default=ParkingStatus.UNKNOWN,
    )
    # Confidence is tracked separately from availability state.
    confidence_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    last_observed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    observation_expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    verified_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow
    )


class ParkingSpace(Base):
    """Per-vehicle-class space allocation or bay group within a ParkingLocation."""

    __tablename__ = "parking_spaces"
    __table_args__ = (
        CheckConstraint("total_slots >= 1", name="ck_parking_space_total_positive"),
        CheckConstraint(
            "available_slots IS NULL OR (available_slots >= 0 AND available_slots <= total_slots)",
            name="ck_parking_space_available_bounds",
        ),
        CheckConstraint(
            "confidence_score IS NULL OR (confidence_score >= 0.0 AND confidence_score <= 1.0)",
            name="ck_parking_space_confidence_range",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    location_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("parking_locations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    space_code: Mapped[str] = mapped_column(String(64), nullable=False)
    vehicle_type: Mapped[VehicleType] = mapped_column(
        SAEnum(VehicleType, name="vehicle_type_enum"),
        nullable=False,
    )
    total_slots: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    available_slots: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    status: Mapped[ParkingStatus] = mapped_column(
        SAEnum(ParkingStatus, name="parking_status_enum"),
        nullable=False,
        default=ParkingStatus.UNKNOWN,
    )
    confidence_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    last_observed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    observation_expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class AvailabilityObservation(Base):
    """Timestamped availability telemetry; expired observations always yield UNKNOWN."""

    __tablename__ = "availability_observations"
    __table_args__ = (
        CheckConstraint(
            "confidence_score >= 0.0 AND confidence_score <= 1.0",
            name="ck_observation_confidence_range",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    location_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("parking_locations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    space_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("parking_spaces.id", ondelete="SET NULL"),
        nullable=True,
    )
    observed_status: Mapped[ParkingStatus] = mapped_column(
        SAEnum(ParkingStatus, name="parking_status_enum"),
        nullable=False,
    )
    available_slots_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    confidence_score: Mapped[float] = mapped_column(Float, nullable=False)
    source_type: Mapped[str] = mapped_column(String(64), nullable=False)
    recorded_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    observed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow, index=True
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class SavedLocation(Base):
    """Persistent bookmark linking an authenticated user to a Nagpur parking location."""

    __tablename__ = "saved_locations"
    __table_args__ = (
        UniqueConstraint("user_id", "location_id", name="uq_saved_locations_user_location"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    location_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("parking_locations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow
    )
