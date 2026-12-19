"""Permit request and inspection schemas."""

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import PermitStatus, VehicleType


class PermitCategoryOut(BaseModel):
    id: UUID
    code: str
    name: str
    description: str
    eligibility_notes: Optional[str] = None
    is_active: bool


class PermitApplicationCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    category_id: UUID
    vehicle_registration: str = Field(min_length=4, max_length=32)
    vehicle_type: VehicleType
    supporting_notes: Optional[str] = Field(default=None, max_length=500)


class PermitRecordOut(BaseModel):
    id: UUID
    user_id: UUID
    category_id: UUID
    category_name: Optional[str] = None
    vehicle_registration: str
    vehicle_type: VehicleType
    nagpur_zone_label: str
    status: PermitStatus
    valid_from: Optional[datetime] = None
    valid_until: Optional[datetime] = None
    created_at: datetime


class PermitApplicationOut(BaseModel):
    id: UUID
    user_id: UUID
    category_id: UUID
    category_name: Optional[str] = None
    vehicle_registration: str
    supporting_notes: Optional[str] = None
    status: PermitStatus
    review_notes: Optional[str] = None
    submitted_at: datetime
    updated_at: datetime
