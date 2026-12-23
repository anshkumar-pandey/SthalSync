"""Authentication, driver registration, and invite-gated employee onboarding routes."""

import hashlib
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.firebase import VerifiedFirebaseToken
from app.core.rate_limit import enforce_otp_rate_limit, enforce_rate_limit, get_otp_rate_limiter
from app.core.security import get_current_principal, get_verified_firebase_token
from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.enums import AuditAction, EmployeeVerificationStatus, UserRole
from app.models.user import EmployeeInviteCode, EmployeeOnboardingVerification, User
from app.schemas.auth import (
    AuthenticatedPrincipal,
    DriverRegisterRequest,
    EmployeeRegisterRequest,
    PhoneVerificationPrepareRequest,
    PhoneVerificationPrepareResponse,
    ProfileUpdateRequest,
    UserIdentityResponse,
)

router = APIRouter(prefix="/auth", tags=["auth"])


def _to_user_identity_response(user: User) -> UserIdentityResponse:
    return UserIdentityResponse(
        id=user.id,
        firebase_uid=user.firebase_uid,
        email=user.email,
        email_verified=bool(user.email_verified),
        phone_verified=bool(user.phone_verified),
        account_verified=bool(user.email_verified and user.phone_verified),
        full_name=user.full_name,
        phone_number=user.phone_number,
        role=user.role,
        employee_verification_status=user.employee_verification_status,
        is_active=user.is_active,
        created_at=user.created_at,
    )


def _find_registration_conflict(
    db: Session,
    token: VerifiedFirebaseToken,
    candidate_phone: str | None,
) -> User | None:
    predicates = [User.firebase_uid == token.uid]
    if token.email:
        predicates.append(func.lower(User.email) == token.email.strip().lower())
    if candidate_phone:
        predicates.append(User.phone_number == candidate_phone)
    return db.scalar(select(User).where(or_(*predicates)))


def _raise_if_registration_conflict(
    existing: User | None,
    token: VerifiedFirebaseToken,
    candidate_phone: str | None,
) -> None:
    if existing is None:
        return
    if existing.firebase_uid == token.uid:
        raise AppError(
            status_code=409,
            code="USER_ALREADY_REGISTERED",
            message="An account profile already exists for this Firebase user.",
        )
    if (
        token.email
        and existing.email
        and existing.email.strip().lower() == token.email.strip().lower()
    ):
        raise AppError(
            status_code=409,
            code="EMAIL_ALREADY_EXISTS",
            message="An account with this email address already exists.",
        )
    if candidate_phone and existing.phone_number == candidate_phone:
        raise AppError(
            status_code=409,
            code="PHONE_NUMBER_ALREADY_EXISTS",
            message="An account with this mobile number already exists.",
        )
    raise AppError(
        status_code=409,
        code="USER_ALREADY_REGISTERED",
        message="An account profile already exists with conflicting credentials.",
    )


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
    token: VerifiedFirebaseToken = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> UserIdentityResponse:
    user = db.scalar(select(User).where(User.id == principal.user_id))
    if user is None:
        raise AppError(status_code=404, code="USER_NOT_FOUND", message="User profile not found.")

    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.phone_number is not None:
        next_phone = payload.phone_number.strip()
        if next_phone != user.phone_number:
            if user.phone_verified:
                raise AppError(
                    status_code=400,
                    code="PHONE_CHANGE_REQUIRES_OTP",
                    message=(
                        "Verified mobile numbers cannot be modified directly via profile settings. "
                        "Use the Firebase Phone OTP flow (/verify-account) to verify and update your number."
                    ),
                )
            phone_owner = db.scalar(
                select(User).where(User.phone_number == next_phone, User.id != user.id)
            )
            if phone_owner is not None:
                raise AppError(
                    status_code=409,
                    code="PHONE_NUMBER_ALREADY_EXISTS",
                    message="This mobile number is already registered with another account.",
                )
            user.phone_number = next_phone
            user.phone_verified = False
            user.phone_verified_at = None

    db.commit()
    db.refresh(user)
    return _to_user_identity_response(user)


@router.post(
    "/verification/sync",
    response_model=AuthenticatedPrincipal,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Synchronize Firebase email_verified and phone_number claims to PostgreSQL",
)
def sync_verification_claims(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
) -> AuthenticatedPrincipal:
    return principal


@router.post(
    "/verification/phone/prepare",
    response_model=PhoneVerificationPrepareResponse,
    dependencies=[Depends(enforce_otp_rate_limit)],
    summary="Rate-limit OTP attempts and verify phone uniqueness before Firebase OTP send",
)
def prepare_phone_verification(
    payload: PhoneVerificationPrepareRequest,
    request: Request,
    token: VerifiedFirebaseToken = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> PhoneVerificationPrepareResponse:
    client_host = request.client.host if request.client else "unknown"
    get_otp_rate_limiter().check(f"otp_uid:{token.uid}:{client_host}")

    conflict = db.scalar(
        select(User).where(
            User.phone_number == payload.phone_number,
            User.firebase_uid != token.uid,
        )
    )
    if conflict is not None:
        raise AppError(
            status_code=409,
            code="PHONE_NUMBER_ALREADY_EXISTS",
            message="This mobile number is already registered to another SthalSync account.",
        )

    return PhoneVerificationPrepareResponse(
        phone_number=payload.phone_number,
        eligible=True,
        message="Mobile number is eligible for Firebase Phone OTP verification.",
    )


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
    candidate_phone = (token.phone_number or payload.phone_number or "").strip() or None
    existing = _find_registration_conflict(db, token, candidate_phone)
    _raise_if_registration_conflict(existing, token, candidate_phone)

    now = datetime.now(timezone.utc)
    normalized_email = token.email.strip().lower() if token.email else None
    user = User(
        firebase_uid=token.uid,
        email=normalized_email,
        email_verified=bool(token.email_verified),
        email_verified_at=now if token.email_verified else None,
        full_name=payload.full_name.strip(),
        phone_number=candidate_phone,
        phone_verified=bool(token.phone_number),
        phone_verified_at=now if token.phone_number else None,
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
    return _to_user_identity_response(user)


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

    candidate_phone = (token.phone_number or payload.phone_number or "").strip() or None
    existing = _find_registration_conflict(db, token, candidate_phone)
    _raise_if_registration_conflict(existing, token, candidate_phone)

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

    normalized_email = token.email.strip().lower() if token.email else None
    user = User(
        firebase_uid=token.uid,
        email=normalized_email,
        email_verified=bool(token.email_verified),
        email_verified_at=now if token.email_verified else None,
        full_name=payload.full_name.strip(),
        phone_number=candidate_phone,
        phone_verified=bool(token.phone_number),
        phone_verified_at=now if token.phone_number else None,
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
    return _to_user_identity_response(user)
