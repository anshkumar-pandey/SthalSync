"""Shared pytest fixtures for SthalSync FastAPI testing without real credentials."""

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Generator, List, Optional

import pytest
from fastapi.testclient import TestClient

from app.core import config as config_module
from app.core import firebase as firebase_module
from app.core.firebase import VerifiedFirebaseToken
from app.core.rate_limit import get_otp_rate_limiter, get_rate_limiter
from app.core.security import get_verified_firebase_token
from app.db import session as session_module
from app.db.session import get_db
from app.main import create_app
from app.models.enums import EmployeeVerificationStatus, UserRole
from app.models.user import User


@dataclass
class FakeScalarQuerySession:
    """Minimal synchronous SQLAlchemy-like fake session for isolated route unit tests."""

    scalar_results: List[Any] = field(default_factory=list)
    scalars_results: List[List[Any]] = field(default_factory=list)
    added: List[Any] = field(default_factory=list)
    deleted: List[Any] = field(default_factory=list)
    committed: bool = False

    def scalar(self, _stmt: Any) -> Any:
        if self.scalar_results:
            return self.scalar_results.pop(0)
        return None

    def scalars(self, _stmt: Any) -> List[Any]:
        if self.scalars_results:
            return self.scalars_results.pop(0)
        return []

    def add(self, obj: Any) -> None:
        if getattr(obj, "id", None) is None:
            setattr(obj, "id", uuid.uuid4())
        now = datetime.now(timezone.utc)
        if getattr(obj, "created_at", None) is None and hasattr(obj, "created_at"):
            setattr(obj, "created_at", now)
        if getattr(obj, "updated_at", None) is None and hasattr(obj, "updated_at"):
            setattr(obj, "updated_at", now)
        if getattr(obj, "submitted_at", None) is None and hasattr(obj, "submitted_at"):
            setattr(obj, "submitted_at", now)
        self.added.append(obj)

    def delete(self, obj: Any) -> None:
        self.deleted.append(obj)

    def flush(self) -> None:
        return None

    def commit(self) -> None:
        self.committed = True

    def refresh(self, _obj: Any) -> None:
        return None

    def close(self) -> None:
        return None


def make_user(
    *,
    role: UserRole = UserRole.DRIVER,
    verification_status: EmployeeVerificationStatus = EmployeeVerificationStatus.NOT_APPLICABLE,
    firebase_uid: str = "uid-test-1",
    email: str = "user@example.in",
    phone_number: Optional[str] = "+919800000000",
    email_verified: bool = True,
    phone_verified: bool = True,
    is_active: bool = True,
) -> User:
    now = datetime.now(timezone.utc)
    return User(
        id=uuid.uuid4(),
        firebase_uid=firebase_uid,
        email=email,
        email_verified=email_verified,
        email_verified_at=now if email_verified else None,
        full_name="Test Citizen",
        phone_number=phone_number,
        phone_verified=phone_verified,
        phone_verified_at=now if phone_verified else None,
        role=role,
        employee_verification_status=verification_status,
        is_active=is_active,
        created_at=now,
        updated_at=now,
    )


def make_token(
    *,
    uid: str = "uid-test-1",
    email: Optional[str] = "user@example.in",
    email_verified: bool = True,
    phone_number: Optional[str] = "+919800000000",
    provider: str = "password",
) -> VerifiedFirebaseToken:
    return VerifiedFirebaseToken(
        uid=uid,
        email=email,
        email_verified=email_verified,
        phone_number=phone_number,
        name="Test Citizen",
        sign_in_provider=provider,
    )


@pytest.fixture()
def app_and_client() -> Generator[tuple[Any, TestClient], None, None]:
    get_rate_limiter().reset()
    get_otp_rate_limiter().reset()
    app = create_app()
    with TestClient(app) as client:
        yield app, client
    app.dependency_overrides.clear()
    get_rate_limiter().reset()
    get_otp_rate_limiter().reset()


@pytest.fixture()
def fake_db() -> FakeScalarQuerySession:
    return FakeScalarQuerySession()


def override_auth_and_db(app: Any, token: VerifiedFirebaseToken, db_session: FakeScalarQuerySession) -> None:
    app.dependency_overrides[get_verified_firebase_token] = lambda: token

    def _get_fake_db() -> Generator[FakeScalarQuerySession, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = _get_fake_db


@pytest.fixture()
def unconfigured_env(monkeypatch: pytest.MonkeyPatch) -> Generator[None, None, None]:
    """Isolate tests from any local backend/.env so default readiness paths test deterministically."""
    empty_settings = config_module.Settings(
        _env_file=None,
        database_url="",
        firebase_project_id="",
        firebase_credentials_path="",
        firebase_client_email="",
        firebase_private_key="",
    )
    monkeypatch.setattr(config_module, "get_settings", lambda: empty_settings)
    monkeypatch.setattr("app.api.v1.health.get_settings", lambda: empty_settings)
    monkeypatch.setattr(firebase_module, "get_settings", lambda: empty_settings)
    monkeypatch.setattr(session_module, "get_settings", lambda: empty_settings)
    monkeypatch.setattr(firebase_module, "_firebase_app", None)
    monkeypatch.setattr(session_module, "_engine", None)
    monkeypatch.setattr(session_module, "_SessionLocal", None)
    yield
