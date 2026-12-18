"""Firebase Admin SDK initialization and server-side ID token verification."""

from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import firebase_admin
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials

from app.core.config import get_settings
from app.core.errors import AppError

_firebase_app: Optional[firebase_admin.App] = None


@dataclass(frozen=True)
class VerifiedFirebaseToken:
    """Verified identity extracted from a Firebase ID token (never trusted raw from client)."""

    uid: str
    email: Optional[str]
    email_verified: bool
    name: Optional[str]
    sign_in_provider: Optional[str]


def _get_or_init_firebase_app() -> firebase_admin.App:
    global _firebase_app
    if _firebase_app is not None:
        return _firebase_app

    settings = get_settings()
    if not settings.is_firebase_configured:
        raise AppError(
            status_code=503,
            code="FIREBASE_NOT_CONFIGURED",
            message=(
                "Firebase Admin SDK is not configured. Complete the manual Firebase setup "
                "and populate backend/.env before verifying authentication tokens."
            ),
        )

    try:
        return firebase_admin.get_app()
    except ValueError:
        pass

    cred: credentials.Base
    cred_path = settings.firebase_credentials_path.strip()
    if cred_path:
        path = Path(cred_path)
        if not path.is_file():
            raise AppError(
                status_code=503,
                code="FIREBASE_CREDENTIALS_MISSING",
                message="Configured FIREBASE_CREDENTIALS_PATH file does not exist.",
            )
        cred = credentials.Certificate(str(path))
    else:
        cred = credentials.Certificate(
            {
                "type": "service_account",
                "project_id": settings.firebase_project_id,
                "client_email": settings.firebase_client_email,
                "private_key": settings.firebase_private_key.replace("\\n", "\n"),
                "token_uri": "https://oauth2.googleapis.com/token",
            }
        )

    _firebase_app = firebase_admin.initialize_app(
        cred, {"projectId": settings.firebase_project_id}
    )
    return _firebase_app


def verify_firebase_id_token(id_token: str) -> VerifiedFirebaseToken:
    """Verify a Firebase ID token on the server and return normalized claims."""
    app = _get_or_init_firebase_app()
    try:
        decoded = firebase_auth.verify_id_token(id_token, app=app, check_revoked=True)
    except Exception as exc:
        raise AppError(
            status_code=401,
            code="INVALID_AUTH_TOKEN",
            message="Invalid, expired, or revoked Firebase authentication token.",
        ) from exc

    firebase_meta = decoded.get("firebase") or {}
    return VerifiedFirebaseToken(
        uid=str(decoded["uid"]),
        email=decoded.get("email"),
        email_verified=bool(decoded.get("email_verified", False)),
        name=decoded.get("name"),
        sign_in_provider=firebase_meta.get("sign_in_provider"),
    )
