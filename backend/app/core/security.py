"""FastAPI authentication and server-side RBAC dependencies."""

from datetime import datetime, timezone
from typing import Callable

from fastapi import Depends, Security
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.firebase import VerifiedFirebaseToken, verify_firebase_id_token
from app.db.session import get_db
from app.models.enums import EmployeeVerificationStatus, UserRole
from app.models.user import User
from app.schemas.auth import AuthenticatedPrincipal

_bearer_scheme = HTTPBearer(auto_error=False)


def _sync_user_verification_from_token(
    db: Session,
    user: User,
    token: VerifiedFirebaseToken,
) -> None:
    """
    Synchronize email & mobile verification flags strictly from authoritative Firebase token claims.

    Client requests can never set verification booleans; only verified Firebase ID token claims
    (`email_verified` and `phone_number`) advance verification state in PostgreSQL.
    """
    now = datetime.now(timezone.utc)
    dirty = False

    token_email_verified = bool(token.email_verified)
    if user.email_verified != token_email_verified:
        user.email_verified = token_email_verified
        user.email_verified_at = now if token_email_verified else None
        dirty = True

    token_phone = token.phone_number.strip() if token.phone_number else None
    if token_phone:
        if user.phone_number != token_phone or not user.phone_verified:
            conflict = db.scalar(
                select(User).where(User.phone_number == token_phone, User.id != user.id)
            )
            if conflict is not None:
                raise AppError(
                    status_code=409,
                    code="PHONE_NUMBER_ALREADY_EXISTS",
                    message="This verified mobile number is already associated with another SthalSync account.",
                )
            user.phone_number = token_phone
            user.phone_verified = True
            user.phone_verified_at = now
            dirty = True
    elif user.phone_verified:
        user.phone_verified = False
        user.phone_verified_at = None
        dirty = True

    if dirty:
        db.commit()
        db.refresh(user)


def get_verified_firebase_token(
    credentials: HTTPAuthorizationCredentials | None = Security(_bearer_scheme),
) -> VerifiedFirebaseToken:
    """Extract Bearer token from Authorization header and verify via Firebase Admin SDK."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise AppError(
            status_code=401,
            code="AUTHENTICATION_REQUIRED",
            message="Missing Bearer authentication token.",
        )
    return verify_firebase_id_token(credentials.credentials)


def get_current_principal(
    token: VerifiedFirebaseToken = Depends(get_verified_firebase_token),
    db: Session = Depends(get_db),
) -> AuthenticatedPrincipal:
    """
    Resolve the authoritative server-side user & RBAC role from PostgreSQL.

    Never trusts roles or permissions supplied in frontend request payloads.
    """
    user = db.scalar(select(User).where(User.firebase_uid == token.uid))
    if user is None:
        raise AppError(
            status_code=403,
            code="PROFILE_NOT_REGISTERED",
            message="Authenticated Firebase account has not completed SthalSync registration.",
        )
    if not user.is_active:
        raise AppError(
            status_code=403,
            code="ACCOUNT_DISABLED",
            message="This account has been deactivated by an administrator.",
        )

    _sync_user_verification_from_token(db, user, token)
    email_verified = bool(user.email_verified)
    phone_verified = bool(user.phone_verified)

    return AuthenticatedPrincipal(
        user_id=user.id,
        firebase_uid=user.firebase_uid,
        email=user.email or token.email,
        email_verified=email_verified,
        phone_verified=phone_verified,
        verified_phone_number=user.phone_number if phone_verified else None,
        account_verified=email_verified and phone_verified,
        full_name=user.full_name,
        phone_number=user.phone_number,
        role=user.role,
        employee_verification_status=user.employee_verification_status,
        is_active=user.is_active,
    )


def get_verified_principal(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
) -> AuthenticatedPrincipal:
    """Enforce mandatory email and Firebase Phone OTP verification on protected endpoints."""
    if not principal.email_verified:
        raise AppError(
            status_code=403,
            code="EMAIL_VERIFICATION_REQUIRED",
            message="Email verification is required before accessing protected SthalSync features.",
        )
    if not principal.phone_verified:
        raise AppError(
            status_code=403,
            code="MOBILE_VERIFICATION_REQUIRED",
            message="Mobile number OTP verification is required before accessing protected SthalSync features.",
        )
    return principal


def require_roles(
    *allowed_roles: UserRole,
    require_verified_employee: bool = True,
) -> Callable[[AuthenticatedPrincipal], AuthenticatedPrincipal]:
    """Enforce verified contact channels, RBAC, and employee approval server-side."""

    def _dependency(
        principal: AuthenticatedPrincipal = Depends(get_verified_principal),
    ) -> AuthenticatedPrincipal:
        if principal.role not in allowed_roles:
            raise AppError(
                status_code=403,
                code="INSUFFICIENT_PERMISSIONS",
                message="You do not have permission to access this resource.",
            )
        if (
            require_verified_employee
            and principal.role == UserRole.GOV_EMPLOYEE
            and principal.employee_verification_status != EmployeeVerificationStatus.VERIFIED
        ):
            raise AppError(
                status_code=403,
                code="EMPLOYEE_APPROVAL_PENDING",
                message=(
                    "Government employee account requires administrator identity verification "
                    "approval before accessing operational endpoints."
                ),
            )
        return principal

    return _dependency
