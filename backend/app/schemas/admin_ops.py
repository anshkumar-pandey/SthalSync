"""Pydantic schemas for Authority Operations & Admin Console endpoints."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.enums import (
    AuditAction,
    EmployeeVerificationStatus,
    LegalVerificationStatus,
    ParkingCategory,
    ParkingStatus,
    ReportStatus,
    UserRole,
    VehicleType,
)


class ParkingLocationUpdate(BaseModel):
    """Metadata-only update; excludes legal_verification_status and operational status."""

    model_config = ConfigDict(extra="forbid")

    name: Optional[str] = Field(default=None, min_length=3, max_length=160)
    ward_or_locality: Optional[str] = Field(default=None, min_length=2, max_length=120)
    address: Optional[str] = Field(default=None, min_length=5, max_length=300)
    postal_code: Optional[str] = Field(default=None, pattern=r"^440\d{3}$")
    category: Optional[ParkingCategory] = None
    is_covered: Optional[bool] = None
    operating_hours: Optional[str] = Field(default=None, max_length=120)
    restrictions_summary: Optional[str] = Field(default=None, max_length=500)
    authority_name: Optional[str] = Field(default=None, max_length=160)
    authority_reference: Optional[str] = Field(default=None, max_length=120)


class ParkingVerificationUpdateRequest(BaseModel):
    """ADMIN-only legal verification status update."""

    model_config = ConfigDict(extra="forbid")

    legal_verification_status: LegalVerificationStatus
    authority_name: Optional[str] = Field(default=None, max_length=160)
    authority_reference: Optional[str] = Field(default=None, max_length=120)
    reason: str = Field(min_length=3, max_length=500)


class ParkingSpaceCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    space_code: str = Field(min_length=2, max_length=64)
    vehicle_type: VehicleType
    total_slots: int = Field(ge=1, le=5000)


class AdminReportDetailOut(BaseModel):
    id: UUID
    location_id: UUID
    location_name: str
    ward_or_locality: str
    reporter_user_id: UUID
    category: str
    claimed_condition: Optional[str] = None
    description: Optional[str] = None
    status: ReportStatus
    auto_modified_availability: bool = False
    latest_review_notes: Optional[str] = None
    latest_reviewer_id: Optional[UUID] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime


class AdminEmployeeVerificationOut(BaseModel):
    verification_id: UUID
    user_id: UUID
    full_name: str
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None
    email_verified: bool = False
    phone_verified: bool = False
    account_verified: bool = False
    is_active: bool = True
    role: UserRole
    employee_code: str
    department_name: str
    designation: Optional[str] = None
    status: EmployeeVerificationStatus
    consent_recorded_at: Optional[datetime] = None
    reviewed_by_admin_id: Optional[UUID] = None
    review_notes: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    created_at: datetime


class AdminUserVerificationOut(BaseModel):
    """Safe account verification summary for administrators (never exposes OTPs or tokens)."""

    id: UUID
    full_name: str
    email: Optional[EmailStr] = None
    phone_number: Optional[str] = None
    role: UserRole
    employee_verification_status: EmployeeVerificationStatus
    email_verified: bool = False
    phone_verified: bool = False
    account_verified: bool = False
    is_active: bool = True
    created_at: datetime


class AdminEmployeeInviteOut(BaseModel):
    id: UUID
    department_name: str
    assigned_ward: Optional[str] = None
    target_email: Optional[EmailStr] = None
    expires_at: datetime
    used_at: Optional[datetime] = None
    created_at: datetime


class AdminEmployeesDirectoryOut(BaseModel):
    verifications: List[AdminEmployeeVerificationOut]
    invites: List[AdminEmployeeInviteOut]


class AuditLogOut(BaseModel):
    id: UUID
    actor_user_id: Optional[UUID] = None
    actor_name: Optional[str] = None
    actor_email: Optional[str] = None
    actor_role: Optional[UserRole] = None
    action: AuditAction
    target_type: str
    target_id: str
    summary: str
    before_state: Optional[Dict[str, Any]] = None
    after_state: Optional[Dict[str, Any]] = None
    ip_address: Optional[str] = None
    created_at: datetime
