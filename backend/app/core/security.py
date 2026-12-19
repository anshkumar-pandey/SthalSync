"""FastAPI authentication and server-side RBAC dependencies."""

from dataclasses import dataclass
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


@dataclass(frozen=True)
class TokenContext:
    token: VerifiedFirebaseToken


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

    return AuthenticatedPrincipal(
        user_id=user.id,
        firebase_uid=user.firebase_uid,
        email=user.email or token.email,
        email_verified=token.email_verified,
        full_name=user.full_name,
        phone_number=user.phone_number,
        role=user.role,
        employee_verification_status=user.employee_verification_status,
        is_active=user.is_active,
    )


def require_roles(
    *allowed_roles: UserRole,
    require_verified_employee: bool = True,
) -> Callable[[AuthenticatedPrincipal], AuthenticatedPrincipal]:
    """Enforce RBAC and employee verification approval server-side."""

    def _dependency(
        principal: AuthenticatedPrincipal = Depends(get_current_principal),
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
