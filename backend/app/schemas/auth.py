"""Authentication, role, and employee onboarding schemas with anti-spoofing guards."""

import re
from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.enums import EmployeeVerificationStatus, UserRole

_E164_REGEX = re.compile(r"^\+[1-9]\d{6,14}$")
_INDIA_E164_REGEX = re.compile(r"^\+91[6-9]\d{9}$")


def normalize_and_validate_e164_phone(raw_value: Optional[str]) -> Optional[str]:
    """Validate E.164 phone format (strict 10-digit Indian mobile validation for +91)."""
    if raw_value is None:
        return None
    cleaned = re.sub(r"[\s\-()]+", "", raw_value.strip())
    if not cleaned:
        return None
    if not _E164_REGEX.match(cleaned):
        raise ValueError(
            "Phone number must be in E.164 format with country code (e.g. +919823000000)."
        )
    if cleaned.startswith("+91") and not _INDIA_E164_REGEX.match(cleaned):
        raise ValueError(
            "Indian mobile numbers (+91) must have 10 digits starting with 6, 7, 8, or 9."
        )
    return cleaned


class AuthenticatedPrincipal(BaseModel):
    """Server-verified identity + authoritative DB role returned by auth dependency."""

    user_id: Optional[UUID] = None
    firebase_uid: str
    email: Optional[EmailStr] = None
    email_verified: bool = False
    phone_verified: bool = False
    verified_phone_number: Optional[str] = None
    account_verified: bool = False
    full_name: str
    phone_number: Optional[str] = None
    role: UserRole
    employee_verification_status: EmployeeVerificationStatus
    is_active: bool = True


class UserIdentityResponse(BaseModel):
    id: UUID
    firebase_uid: str
    email: Optional[EmailStr] = None
    email_verified: bool = False
    phone_verified: bool = False
    account_verified: bool = False
    full_name: str
    phone_number: Optional[str] = None
    role: UserRole
    employee_verification_status: EmployeeVerificationStatus
    is_active: bool
    created_at: datetime


class DriverRegisterRequest(BaseModel):
    """Driver registration payload. Extra fields like `role` or verification flags are forbidden."""

    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=2, max_length=120)
    phone_number: Optional[str] = Field(default=None, min_length=8, max_length=24)

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, value: Optional[str]) -> Optional[str]:
        return normalize_and_validate_e164_phone(value)


class EmployeeRegisterRequest(BaseModel):
    """Government employee registration requiring an admin-issued single-use invite code."""

    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=2, max_length=120)
    phone_number: Optional[str] = Field(default=None, min_length=8, max_length=24)
    invite_code: str = Field(min_length=8, max_length=64)
    employee_code: str = Field(min_length=2, max_length=64)
    department_name: str = Field(min_length=2, max_length=160)
    designation: Optional[str] = Field(default=None, max_length=120)
    consent_acknowledged: bool

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, value: Optional[str]) -> Optional[str]:
        return normalize_and_validate_e164_phone(value)


class PhoneVerificationPrepareRequest(BaseModel):
    """Pre-OTP validation request; OTP generation/delivery is handled solely by Firebase."""

    model_config = ConfigDict(extra="forbid")

    phone_number: str = Field(min_length=8, max_length=24)

    @field_validator("phone_number")
    @classmethod
    def validate_required_phone(cls, value: str) -> str:
        normalized = normalize_and_validate_e164_phone(value)
        if not normalized:
            raise ValueError("A valid mobile number with country code is required.")
        return normalized


class PhoneVerificationPrepareResponse(BaseModel):
    phone_number: str
    eligible: bool = True
    message: str


class EmployeeInviteCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    department_name: str = Field(min_length=2, max_length=160)
    assigned_ward: Optional[str] = Field(default=None, max_length=120)
    target_email: Optional[EmailStr] = None
    expires_in_hours: int = Field(default=72, ge=1, le=720)


class EmployeeVerificationDecisionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    decision: EmployeeVerificationStatus
    review_notes: str = Field(min_length=3, max_length=1000)


class ProfileUpdateRequest(BaseModel):
    """Editable profile fields only — roles and verification flags are excluded."""

    model_config = ConfigDict(extra="forbid")

    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    phone_number: Optional[str] = Field(default=None, min_length=8, max_length=24)

    @field_validator("phone_number")
    @classmethod
    def validate_phone(cls, value: Optional[str]) -> Optional[str]:
        return normalize_and_validate_e164_phone(value)
