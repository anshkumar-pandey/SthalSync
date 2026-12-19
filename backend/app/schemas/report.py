"""Driver report and admin review schemas."""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.enums import ReportStatus
from app.schemas.parking import _validate_nagpur_lat, _validate_nagpur_lng


class DriverReportCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    location_id: UUID
    category: str = Field(min_length=3, max_length=80)
    claimed_condition: Optional[str] = Field(default=None, max_length=80)
    description: Optional[str] = Field(default=None, min_length=5, max_length=1000)
    reporter_latitude: Optional[float] = None
    reporter_longitude: Optional[float] = None

    @field_validator("reporter_latitude")
    @classmethod
    def check_lat(cls, value: Optional[float]) -> Optional[float]:
        return _validate_nagpur_lat(value) if value is not None else None

    @field_validator("reporter_longitude")
    @classmethod
    def check_lng(cls, value: Optional[float]) -> Optional[float]:
        return _validate_nagpur_lng(value) if value is not None else None

    @model_validator(mode="after")
    def validate_coordinate_pair(self) -> "DriverReportCreate":
        has_lat = self.reporter_latitude is not None
        has_lng = self.reporter_longitude is not None
        if has_lat != has_lng:
            raise ValueError(
                "Both reporter_latitude and reporter_longitude must be provided together, or both omitted."
            )
        return self


class DriverReportOut(BaseModel):
    id: UUID
    location_id: UUID
    location_name: Optional[str] = None
    ward_or_locality: Optional[str] = None
    reporter_user_id: UUID
    category: str
    claimed_condition: Optional[str] = None
    description: Optional[str] = None
    status: ReportStatus
    auto_modified_availability: bool = False
    latest_review_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AdminReportDecisionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    decision_status: ReportStatus
    review_notes: str = Field(min_length=3, max_length=1000)
