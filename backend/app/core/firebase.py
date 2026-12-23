"""Firebase Admin SDK initialization and server-side ID token verification."""

import logging
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

import firebase_admin
from firebase_admin import auth as firebase_auth
from firebase_admin import credentials

from app.core.config import get_settings
from app.core.errors import AppError, redact_sensitive_text

logger = logging.getLogger("sthalsync.firebase")

_firebase_app: Optional[firebase_admin.App] = None


def _clean_env_str(raw: str) -> str:
    cleaned = raw.strip()
    if len(cleaned) >= 2 and cleaned[0] == cleaned[-1] and cleaned[0] in {"'", '"'}:
        cleaned = cleaned[1:-1]
    return cleaned.strip()


@dataclass(frozen=True)
class VerifiedFirebaseToken:
    """Verified identity extracted from a Firebase ID token (never trusted raw from client)."""

    uid: str
    email: Optional[str]
    email_verified: bool
    phone_number: Optional[str]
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

    project_id = _clean_env_str(settings.firebase_project_id)
    cred_path = _clean_env_str(settings.firebase_credentials_path)
    try:
        cred: credentials.Base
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
            private_key = _clean_env_str(settings.firebase_private_key).replace("\\n", "\n")
            cred = credentials.Certificate(
                {
                    "type": "service_account",
                    "project_id": project_id,
                    "client_email": _clean_env_str(settings.firebase_client_email),
                    "private_key": private_key,
                    "token_uri": "https://oauth2.googleapis.com/token",
                }
            )

        _firebase_app = firebase_admin.initialize_app(cred, {"projectId": project_id})
        return _firebase_app
    except AppError:
        raise
    except Exception as exc:
        logger.error(
            "Firebase Admin SDK initialization failed (%s): %s",
            type(exc).__name__,
            redact_sensitive_text(str(exc)),
        )
        raise AppError(
            status_code=503,
            code="FIREBASE_CONFIGURATION_ERROR",
            message=(
                "Firebase Admin SDK initialization failed. Verify FIREBASE_PROJECT_ID, "
                "FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY formatting."
            ),
        ) from exc


def verify_firebase_id_token(id_token: str) -> VerifiedFirebaseToken:
    """Verify a Firebase ID token on the server and return normalized claims."""
    app = _get_or_init_firebase_app()
    try:
        decoded = firebase_auth.verify_id_token(id_token, app=app, check_revoked=True)
    except Exception as exc:
        logger.warning("Firebase ID token verification failed (%s)", type(exc).__name__)
        raise AppError(
            status_code=401,
            code="INVALID_AUTH_TOKEN",
            message="Invalid, expired, or revoked Firebase authentication token.",
        ) from exc

    firebase_meta = decoded.get("firebase") or {}
    raw_phone = decoded.get("phone_number")
    return VerifiedFirebaseToken(
        uid=str(decoded["uid"]),
        email=decoded.get("email"),
        email_verified=bool(decoded.get("email_verified", False)),
        phone_number=str(raw_phone).strip() if raw_phone else None,
        name=decoded.get("name"),
        sign_in_provider=firebase_meta.get("sign_in_provider"),
    )
