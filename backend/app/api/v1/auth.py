"""Authentication, driver registration, and invite-gated employee onboarding routes."""

import hashlib
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.firebase import VerifiedFirebaseToken
from app.core.rate_limit import enforce_rate_limit
from app.core.security import get_current_principal, get_verified_firebase_token
from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.enums import AuditAction, EmployeeVerificationStatus, UserRole
from app.models.user import EmployeeInviteCode, EmployeeOnboardingVerification, User
from app.schemas.auth import (
    AuthenticatedPrincipal,
    DriverRegisterRequest,
    EmployeeRegisterRequest,
    ProfileUpdateRequest,
    UserIdentityResponse,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def hash_invite_code(raw_code: str) -> str:
    return hashlib.sha256(raw_code.strip().encode("utf-8")).hexdigest()


@router.get("/me", response_model=AuthenticatedPrincipal, summary="Current user identity & RBAC role")
def read_current_user(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
) -> AuthenticatedPrincipal:
    return principal


@router.patch(
    "/me",
    response_model=UserIdentityResponse,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Update current user's profile fields (excluding role/verification)",
)
def update_current_profile(
    payload: ProfileUpdateRequest,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: Session = Depends(get_db),
) -> UserIdentityResponse:
    user = db.scalar(select(User).where(User.id == principal.user_id))
    if user is None:
        raise AppError(status_code=404, code="USER_NOT_FOUND", message="User profile not found.")

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.phone_number is not None:
        user.phone_number = payload.phone_number.strip()

    db.commit()
    db.refresh(user)
    return UserIdentityResponse.model_validate(user, from_attributes=True)


@router.post(
    "/register/driver",
    status_code=201,
    response_model=UserIdentityResponse,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Register an authenticated Firebase identity as a DRIVER",
)
def register_driver(
    payload: DriverRegisterRequest,
    request: Request,
    token: VerifiedFirebaseToken = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> UserIdentityResponse:
    existing = db.scalar(select(User).where(User.firebase_uid == token.uid))
    if existing is not None:
        raise AppError(
            status_code=409,
            code="USER_ALREADY_REGISTERED",
            message="An account profile already exists for this Firebase user.",
        )

    user = User(
        firebase_uid=token.uid,
        email=token.email,
        full_name=payload.full_name.strip(),
        phone_number=payload.phone_number.strip() if payload.phone_number else None,
        # Role is assigned strictly server-side; never trusted from client payload.
        role=UserRole.DRIVER,
        employee_verification_status=EmployeeVerificationStatus.NOT_APPLICABLE,
        is_active=True,
    )
    db.add(user)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=user.id,
            actor_role=UserRole.DRIVER,
            action=AuditAction.USER_REGISTERED,
            target_type="user",
            target_id=str(user.id),
            summary="Driver account registered via Firebase authentication.",
            after_state={"role": user.role.value},
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
    db.refresh(user)
    return UserIdentityResponse.model_validate(user, from_attributes=True)


@router.post(
    "/register/employee",
    status_code=201,
    response_model=UserIdentityResponse,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Onboard a government employee with an admin-issued single-use invite code",
)
def register_government_employee(
    payload: EmployeeRegisterRequest,
    request: Request,
    token: VerifiedFirebaseToken = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> UserIdentityResponse:
    if not payload.consent_acknowledged:
        raise AppError(
            status_code=400,
            code="CONSENT_REQUIRED",
            message="Identity verification consent acknowledgement is required.",
        )

    existing = db.scalar(select(User).where(User.firebase_uid == token.uid))
    if existing is not None:
        raise AppError(
            status_code=409,
            code="USER_ALREADY_REGISTERED",
            message="An account profile already exists for this Firebase user.",
        )

    now = datetime.now(timezone.utc)
    hashed = hash_invite_code(payload.invite_code)
    invite = db.scalar(select(EmployeeInviteCode).where(EmployeeInviteCode.code_hash == hashed))
    if invite is None:
        raise AppError(
            status_code=403,
            code="INVALID_INVITE_CODE",
            message="Employee invitation code is invalid.",
        )
    if invite.used_at is not None or invite.expires_at <= now:
        raise AppError(
            status_code=403,
            code="EXPIRED_OR_USED_INVITE",
            message="Employee invitation code has already been used or expired.",
        )
    if invite.target_email and (
        not token.email or invite.target_email.lower() != token.email.lower()
    ):
        raise AppError(
            status_code=403,
            code="INVITE_EMAIL_MISMATCH",
            message="This invitation code was issued for a different official email address.",
        )

    user = User(
        firebase_uid=token.uid,
        email=token.email,
        full_name=payload.full_name.strip(),
        phone_number=payload.phone_number.strip() if payload.phone_number else None,
        role=UserRole.GOV_EMPLOYEE,
        # Employee remains locked out of operational/admin routes until Admin approves.
        employee_verification_status=EmployeeVerificationStatus.PENDING_APPROVAL,
        is_active=True,
    )
    db.add(user)
    db.flush()

    invite.used_by_user_id = user.id
    invite.used_at = now

    verification = EmployeeOnboardingVerification(
        user_id=user.id,
        employee_code=payload.employee_code.strip(),
        department_name=payload.department_name.strip(),
        designation=payload.designation.strip() if payload.designation else None,
        consent_recorded_at=now,
        status=EmployeeVerificationStatus.PENDING_APPROVAL,
    )
    db.add(verification)

    db.add(
        AuditLog(
            actor_user_id=user.id,
            actor_role=UserRole.GOV_EMPLOYEE,
            action=AuditAction.USER_REGISTERED,
            target_type="user",
            target_id=str(user.id),
            summary="Government employee onboarded with invite code; pending admin verification.",
            after_state={
                "role": user.role.value,
                "employee_verification_status": user.employee_verification_status.value,
                "department_name": verification.department_name,
            },
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
    db.refresh(user)
    return UserIdentityResponse.model_validate(user, from_attributes=True)
