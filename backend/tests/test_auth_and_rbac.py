"""Tests for Firebase token verification boundaries, RBAC, and anti-spoofing."""

import uuid
from datetime import datetime, timedelta, timezone

import pytest

from app.api.v1.auth import hash_invite_code
from app.core.firebase import verify_firebase_id_token
from app.models.enums import (
    EmployeeVerificationStatus,
    LegalVerificationStatus,
    ParkingCategory,
    ParkingStatus,
    UserRole,
)
from app.models.parking import AvailabilityObservation, ParkingLocation
from app.models.user import EmployeeInviteCode
from tests.conftest import make_token, make_user, override_auth_and_db


def test_missing_bearer_token_returns_401(app_and_client):
    _, client = app_and_client
    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 401
    assert resp.json()["error"]["code"] == "AUTHENTICATION_REQUIRED"


def test_firebase_unconfigured_token_verification_fails_safely(
    app_and_client, unconfigured_env
):
    _, client = app_and_client
    resp = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer fake-token-value"},
    )
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "FIREBASE_NOT_CONFIGURED"


def test_invalid_firebase_token_raises_401_when_firebase_rejects(monkeypatch):
    monkeypatch.setattr("app.core.firebase._get_or_init_firebase_app", lambda: object())

    def _raise(*_args, **_kwargs):
        raise ValueError("Invalid token signature")

    monkeypatch.setattr("app.core.firebase.firebase_auth.verify_id_token", _raise)
    with pytest.raises(Exception) as exc_info:
        verify_firebase_id_token("bad-token")
    assert getattr(exc_info.value, "status_code", None) == 401
    assert getattr(exc_info.value, "code", None) == "INVALID_AUTH_TOKEN"


def test_public_admin_registration_endpoint_does_not_exist(app_and_client):
    _, client = app_and_client
    resp = client.post("/api/v1/auth/register/admin", json={})
    assert resp.status_code == 404


def test_driver_registration_rejects_client_supplied_role_field(app_and_client, fake_db):
    app, client = app_and_client
    override_auth_and_db(app, make_token(uid="uid-driver-1"), fake_db)

    resp = client.post(
        "/api/v1/auth/register/driver",
        json={"full_name": "Ansh Citizen", "role": "ADMIN"},
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"


def test_driver_registration_assigns_driver_role_server_side(app_and_client, fake_db):
    app, client = app_and_client
    override_auth_and_db(app, make_token(uid="uid-driver-2", email="driver@nagpur.in"), fake_db)

    resp = client.post(
        "/api/v1/auth/register/driver",
        json={"full_name": "Ansh Citizen", "phone_number": "+919823000000"},
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["role"] == "DRIVER"
    assert body["employee_verification_status"] == "NOT_APPLICABLE"
    assert fake_db.committed is True


def test_driver_blocked_from_admin_routes_with_403(app_and_client, fake_db):
    app, client = app_and_client
    driver = make_user(role=UserRole.DRIVER)
    fake_db.scalar_results = [driver]
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), fake_db)

    resp = client.get("/api/v1/admin/analytics/summary")
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "INSUFFICIENT_PERMISSIONS"


def test_pending_government_employee_blocked_from_admin_routes(app_and_client, fake_db):
    app, client = app_and_client
    pending_emp = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.PENDING_APPROVAL,
    )
    fake_db.scalar_results = [pending_emp]
    override_auth_and_db(app, make_token(uid=pending_emp.firebase_uid), fake_db)

    resp = client.get("/api/v1/admin/analytics/summary")
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "EMPLOYEE_APPROVAL_PENDING"


def test_verified_gov_employee_allowed_ops_but_blocked_from_admin_only_invites(
    app_and_client, fake_db
):
    app, client = app_and_client
    verified_emp = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    fake_db.scalar_results = [verified_emp, 0]
    override_auth_and_db(app, make_token(uid=verified_emp.firebase_uid), fake_db)

    ok_resp = client.get("/api/v1/admin/analytics/summary")
    assert ok_resp.status_code == 200
    assert ok_resp.json()["city"] == "Nagpur"

    fake_db.scalar_results = [verified_emp]
    denied_resp = client.post(
        "/api/v1/admin/employees/invites",
        json={"department_name": "NMC Traffic Wing"},
    )
    assert denied_resp.status_code == 403
    assert denied_resp.json()["error"]["code"] == "INSUFFICIENT_PERMISSIONS"


def test_admin_can_issue_single_use_hashed_employee_invite(app_and_client, fake_db):
    app, client = app_and_client
    admin_user = make_user(role=UserRole.ADMIN, firebase_uid="uid-admin-1")
    fake_db.scalar_results = [admin_user]
    override_auth_and_db(app, make_token(uid=admin_user.firebase_uid), fake_db)

    resp = client.post(
        "/api/v1/admin/employees/invites",
        json={"department_name": "Nagpur Smart Parking Cell", "assigned_ward": "Sitabuldi"},
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["invite_code"].startswith("STHAL-NAG-")
    stored_invite = next(obj for obj in fake_db.added if isinstance(obj, EmployeeInviteCode))
    assert stored_invite.code_hash == hash_invite_code(body["invite_code"])
    assert stored_invite.code_hash != body["invite_code"]


def test_employee_onboarding_requires_valid_invite_and_stays_pending(app_and_client, fake_db):
    app, client = app_and_client
    raw_invite = "STHAL-NAG-TESTCODE123"
    invite = EmployeeInviteCode(
        code_hash=hash_invite_code(raw_invite),
        department_name="Nagpur Municipal Corporation",
        assigned_ward="Dharampeth",
        target_email="officer@nmc.gov.in",
        issued_by_admin_id=make_user(role=UserRole.ADMIN).id,
        expires_at=datetime.now(timezone.utc) + timedelta(hours=24),
    )
    # 1st scalar: existing user lookup -> None; 2nd scalar: invite code lookup -> invite
    fake_db.scalar_results = [None, invite]
    override_auth_and_db(
        app,
        make_token(uid="uid-emp-pending", email="officer@nmc.gov.in"),
        fake_db,
    )

    resp = client.post(
        "/api/v1/auth/register/employee",
        json={
            "full_name": "R. Deshmukh",
            "invite_code": raw_invite,
            "employee_code": "NMC-204",
            "department_name": "Nagpur Municipal Corporation",
            "consent_acknowledged": True,
        },
    )
    assert resp.status_code == 201
    data = resp.json()
    assert data["role"] == "GOV_EMPLOYEE"
    assert data["employee_verification_status"] == "PENDING_APPROVAL"


def _make_verified_nagpur_zone() -> ParkingLocation:
    return ParkingLocation(
        id=uuid.uuid4(),
        slug="sadar-verified-zone",
        name="Sadar Test Zone",
        city="Nagpur",
        state="Maharashtra",
        ward_or_locality="Sadar",
        address="Mount Rd, Sadar, Nagpur",
        postal_code="440001",
        category=ParkingCategory.OFF_STREET_LOT,
        latitude=21.1610,
        longitude=79.0800,
        coordinates="POINT(79.0800 21.1610)",
        legal_verification_status=LegalVerificationStatus.VERIFIED_LEGAL,
        current_status=ParkingStatus.UNKNOWN,
        confidence_score=None,
    )


def test_unauthorized_roles_cannot_submit_official_observations(app_and_client, fake_db):
    app, client = app_and_client
    zone_id = uuid.uuid4()

    # Scenario 13a: DRIVER cannot submit official observations
    driver = make_user(role=UserRole.DRIVER)
    fake_db.scalar_results = [driver]
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), fake_db)
    driver_resp = client.post(
        f"/api/v1/parking/zones/{zone_id}/observations",
        json={
            "observed_status": "AVAILABLE",
            "confidence_score": 0.9,
            "source_type": "GOV_WARDEN",
        },
    )
    assert driver_resp.status_code == 403
    assert driver_resp.json()["error"]["code"] == "INSUFFICIENT_PERMISSIONS"

    # Scenario 13b: Unapproved GOV_EMPLOYEE cannot submit official observations
    pending_emp = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.PENDING_APPROVAL,
    )
    fake_db.scalar_results = [pending_emp]
    override_auth_and_db(app, make_token(uid=pending_emp.firebase_uid), fake_db)
    pending_resp = client.post(
        f"/api/v1/parking/zones/{zone_id}/observations",
        json={
            "observed_status": "AVAILABLE",
            "confidence_score": 0.9,
            "source_type": "GOV_WARDEN",
        },
    )
    assert pending_resp.status_code == 403
    assert pending_resp.json()["error"]["code"] == "EMPLOYEE_APPROVAL_PENDING"


def test_gov_employee_cannot_impersonate_admin_or_sensor_sources(app_and_client, fake_db):
    app, client = app_and_client
    zone = _make_verified_nagpur_zone()
    emp = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    override_auth_and_db(app, make_token(uid=emp.firebase_uid), fake_db)

    # Scenario 14a: GOV_EMPLOYEE blocked from claiming ADMIN_MANUAL
    fake_db.scalar_results = [emp]
    admin_src_resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "observed_status": "AVAILABLE",
            "confidence_score": 0.9,
            "source_type": "ADMIN_MANUAL",
        },
    )
    assert admin_src_resp.status_code == 403
    assert admin_src_resp.json()["error"]["code"] == "UNAUTHORIZED_OBSERVATION_SOURCE"

    # Scenario 14b: GOV_EMPLOYEE blocked from claiming AUTHORIZED_SENSOR
    fake_db.scalar_results = [emp]
    sensor_src_resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "observed_status": "AVAILABLE",
            "confidence_score": 0.9,
            "source_type": "AUTHORIZED_SENSOR",
        },
    )
    assert sensor_src_resp.status_code == 403
    assert sensor_src_resp.json()["error"]["code"] == "UNAUTHORIZED_OBSERVATION_SOURCE"

    # Scenario 14c: Verified GOV_EMPLOYEE succeeds with GOV_WARDEN
    fake_db.scalar_results = [emp, zone]
    fake_db.scalars_results = [[]]
    warden_resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "observed_status": "AVAILABLE",
            "confidence_score": 0.88,
            "source_type": "GOV_WARDEN",
        },
    )
    assert warden_resp.status_code == 201
    assert any(isinstance(obj, AvailabilityObservation) for obj in fake_db.added)


def test_admin_can_submit_admin_manual_observation(app_and_client, fake_db):
    app, client = app_and_client
    zone = _make_verified_nagpur_zone()
    admin_user = make_user(role=UserRole.ADMIN, firebase_uid="uid-admin-obs")
    fake_db.scalar_results = [admin_user, zone]
    fake_db.scalars_results = [[]]
    override_auth_and_db(app, make_token(uid=admin_user.firebase_uid), fake_db)

    resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "observed_status": "OCCUPIED",
            "available_slots_count": 0,
            "confidence_score": 0.95,
            "source_type": "ADMIN_MANUAL",
        },
    )
    assert resp.status_code == 201
    assert resp.json()["effective_status"] == "OCCUPIED"


def test_auth_me_returns_403_profile_not_registered_for_new_firebase_user(app_and_client, fake_db):
    app, client = app_and_client
    fake_db.scalar_results = [None]
    override_auth_and_db(app, make_token(uid="uid-new-1", email="new@nagpur.in"), fake_db)

    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "PROFILE_NOT_REGISTERED"


def test_auth_me_returns_principal_after_driver_registration(app_and_client, fake_db):
    app, client = app_and_client
    driver = make_user(role=UserRole.DRIVER, firebase_uid="uid-driver-me", email="driver.me@nagpur.in")
    fake_db.scalar_results = [driver]
    override_auth_and_db(
        app,
        make_token(uid=driver.firebase_uid, email=driver.email),
        fake_db,
    )

    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 200
    body = resp.json()
    assert body["firebase_uid"] == "uid-driver-me"
    assert body["email"] == "driver.me@nagpur.in"
    assert body["role"] == "DRIVER"
    assert body["is_active"] is True


def test_auth_me_handles_database_failure_with_structured_503(app_and_client):
    from sqlalchemy.exc import OperationalError
    from app.core.security import get_verified_firebase_token
    from app.db.session import get_db

    app, client = app_and_client
    app.dependency_overrides[get_verified_firebase_token] = lambda: make_token(uid="uid-db-err")

    class _DownDb:
        def scalar(self, _stmt):
            raise OperationalError("SELECT", {}, Exception("connection failed"))

    def _yield_down_db():
        yield _DownDb()

    app.dependency_overrides[get_db] = _yield_down_db
    resp = client.get("/api/v1/auth/me")
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "DATABASE_UNAVAILABLE"


def test_malformed_firebase_private_key_returns_structured_503(app_and_client, monkeypatch):
    from app.core import config as config_module
    from app.core import firebase as firebase_module

    bad_settings = config_module.Settings(
        _env_file=None,
        database_url="",
        firebase_project_id="sthalsync-prod",
        firebase_credentials_path="",
        firebase_client_email="svc@sthalsync-prod.iam.gserviceaccount.com",
        firebase_private_key="\"not-a-valid-pem-key\"",
    )
    monkeypatch.setattr(firebase_module, "_firebase_app", None)
    monkeypatch.setattr(firebase_module, "get_settings", lambda: bad_settings)
    monkeypatch.setattr(firebase_module.firebase_admin, "get_app", lambda: (_ for _ in ()).throw(ValueError("not initialized")))

    _, client = app_and_client
    resp = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer any-token"},
    )
    assert resp.status_code == 503
    assert resp.json()["error"]["code"] == "FIREBASE_CONFIGURATION_ERROR"

