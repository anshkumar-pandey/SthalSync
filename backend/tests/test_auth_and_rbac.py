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


def test_unverified_email_blocked_from_protected_driver_and_admin_routes(app_and_client, fake_db):
    app, client = app_and_client
    driver = make_user(role=UserRole.DRIVER, email_verified=False, phone_verified=False, phone_number=None)
    fake_db.scalar_results = [driver]
    override_auth_and_db(
        app,
        make_token(uid=driver.firebase_uid, email=driver.email, email_verified=False, phone_number=None),
        fake_db,
    )

    resp = client.get("/api/v1/parking/saved")
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "EMAIL_VERIFICATION_REQUIRED"

    admin = make_user(role=UserRole.ADMIN, firebase_uid="uid-admin-unverif", email_verified=False, phone_verified=False, phone_number=None)
    fake_db.scalar_results = [admin]
    override_auth_and_db(
        app,
        make_token(uid=admin.firebase_uid, email=admin.email, email_verified=False, phone_number=None),
        fake_db,
    )
    admin_resp = client.get("/api/v1/admin/analytics/summary")
    assert admin_resp.status_code == 403
    assert admin_resp.json()["error"]["code"] == "EMAIL_VERIFICATION_REQUIRED"


def test_unverified_mobile_blocked_from_protected_driver_and_admin_routes(app_and_client, fake_db):
    app, client = app_and_client
    driver = make_user(role=UserRole.DRIVER, email_verified=True, phone_verified=False, phone_number="+919823000000")
    fake_db.scalar_results = [driver]
    override_auth_and_db(
        app,
        make_token(uid=driver.firebase_uid, email=driver.email, email_verified=True, phone_number=None),
        fake_db,
    )

    resp = client.get("/api/v1/permits/me")
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "MOBILE_VERIFICATION_REQUIRED"


def test_verification_sync_reads_authoritative_firebase_claims_and_blocks_client_flags(
    app_and_client, fake_db
):
    app, client = app_and_client
    driver = make_user(
        role=UserRole.DRIVER,
        firebase_uid="uid-sync-1",
        email="sync@nagpur.in",
        email_verified=False,
        phone_verified=False,
        phone_number="+919823000001",
    )
    # 1st scalar: user lookup; 2nd scalar: conflict check on new phone_number
    fake_db.scalar_results = [driver, None]
    override_auth_and_db(
        app,
        make_token(
            uid=driver.firebase_uid,
            email=driver.email,
            email_verified=True,
            phone_number="+919823000001",
        ),
        fake_db,
    )

    resp = client.post("/api/v1/auth/verification/sync")
    assert resp.status_code == 200
    body = resp.json()
    assert body["email_verified"] is True
    assert body["phone_verified"] is True
    assert body["account_verified"] is True
    assert body["verified_phone_number"] == "+919823000001"
    assert fake_db.committed is True

    # Client cannot supply email_verified or phone_verified flags via register or PATCH /auth/me
    forbid_reg = client.post(
        "/api/v1/auth/register/driver",
        json={"full_name": "Spoofer", "email_verified": True},
    )
    assert forbid_reg.status_code == 422

    fake_db.scalar_results = [driver]
    forbid_patch = client.patch(
        "/api/v1/auth/me",
        json={"phone_verified": True},
    )
    assert forbid_patch.status_code == 422


def test_prepare_phone_verification_validates_duplicate_format_and_rate_limit(
    app_and_client, fake_db
):
    app, client = app_and_client
    override_auth_and_db(app, make_token(uid="uid-otp-1", phone_number=None), fake_db)

    bad_india = client.post(
        "/api/v1/auth/verification/phone/prepare",
        json={"phone_number": "+911234567890"},
    )
    assert bad_india.status_code == 422

    other_user = make_user(firebase_uid="uid-other", phone_number="+919823000099")
    fake_db.scalar_results = [other_user]
    dup_resp = client.post(
        "/api/v1/auth/verification/phone/prepare",
        json={"phone_number": "+919823000099"},
    )
    assert dup_resp.status_code == 409
    assert dup_resp.json()["error"]["code"] == "PHONE_NUMBER_ALREADY_EXISTS"

    for _ in range(3):
        fake_db.scalar_results = [None]
        ok_resp = client.post(
            "/api/v1/auth/verification/phone/prepare",
            json={"phone_number": "+919823000088"},
        )
        assert ok_resp.status_code == 200

    # 6th attempt within OTP window is rate-limited
    fake_db.scalar_results = [None]
    throttled = client.post(
        "/api/v1/auth/verification/phone/prepare",
        json={"phone_number": "+919823000088"},
    )
    assert throttled.status_code == 429
    assert throttled.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"


def test_duplicate_email_and_phone_rejected_during_driver_registration(app_and_client, fake_db):
    app, client = app_and_client
    existing_email_user = make_user(firebase_uid="uid-existing-1", email="taken@nagpur.in")
    fake_db.scalar_results = [existing_email_user]
    override_auth_and_db(
        app,
        make_token(uid="uid-new-dup-email", email="taken@nagpur.in", phone_number=None),
        fake_db,
    )

    email_resp = client.post(
        "/api/v1/auth/register/driver",
        json={"full_name": "Duplicate Email User", "phone_number": "+919823000777"},
    )
    assert email_resp.status_code == 409
    assert email_resp.json()["error"]["code"] == "EMAIL_ALREADY_EXISTS"

    existing_phone_user = make_user(
        firebase_uid="uid-existing-2",
        email="other@nagpur.in",
        phone_number="+919823000888",
    )
    fake_db.scalar_results = [existing_phone_user]
    override_auth_and_db(
        app,
        make_token(uid="uid-new-dup-phone", email="fresh@nagpur.in", phone_number=None),
        fake_db,
    )

    phone_resp = client.post(
        "/api/v1/auth/register/driver",
        json={"full_name": "Duplicate Phone User", "phone_number": "+919823000888"},
    )
    assert phone_resp.status_code == 409
    assert phone_resp.json()["error"]["code"] == "PHONE_NUMBER_ALREADY_EXISTS"


def test_patch_me_phone_change_requires_otp_when_verified_and_preserves_full_name_edits(
    app_and_client, fake_db
):
    app, client = app_and_client
    driver = make_user(
        role=UserRole.DRIVER,
        firebase_uid="uid-patch-phone",
        phone_number="+919823000111",
        phone_verified=True,
    )
    fake_db.scalar_results = [driver, driver]
    override_auth_and_db(
        app,
        make_token(uid=driver.firebase_uid, phone_number="+919823000111"),
        fake_db,
    )

    # Verified mobile number cannot be changed via PATCH /auth/me directly
    blocked_resp = client.patch(
        "/api/v1/auth/me",
        json={"phone_number": "+919823000222"},
    )
    assert blocked_resp.status_code == 400
    assert blocked_resp.json()["error"]["code"] == "PHONE_CHANGE_REQUIRES_OTP"
    assert driver.phone_number == "+919823000111"
    assert driver.phone_verified is True

    # Editing full_name on a verified account continues to succeed cleanly
    fake_db.scalar_results = [driver, driver]
    name_resp = client.patch(
        "/api/v1/auth/me",
        json={"full_name": "Verified Citizen Updated"},
    )
    assert name_resp.status_code == 200
    assert name_resp.json()["full_name"] == "Verified Citizen Updated"
    assert name_resp.json()["phone_verified"] is True

    # Changing phone via Firebase Phone Auth + /verification/sync updates number and drops old number
    fake_db.scalar_results = [driver, None]
    override_auth_and_db(
        app,
        make_token(uid=driver.firebase_uid, phone_number="+919823000222"),
        fake_db,
    )
    sync_resp = client.post("/api/v1/auth/verification/sync")
    assert sync_resp.status_code == 200
    assert sync_resp.json()["verified_phone_number"] == "+919823000222"
    assert sync_resp.json()["phone_verified"] is True
    assert driver.phone_number == "+919823000222"


def test_patch_me_allows_updating_unverified_phone_before_otp(app_and_client, fake_db):
    app, client = app_and_client
    driver = make_user(
        role=UserRole.DRIVER,
        firebase_uid="uid-unverif-patch",
        phone_number="+919823000111",
        phone_verified=False,
    )
    fake_db.scalar_results = [driver, driver, None]
    override_auth_and_db(
        app,
        make_token(uid=driver.firebase_uid, email_verified=True, phone_number=None),
        fake_db,
    )

    resp = client.patch(
        "/api/v1/auth/me",
        json={"phone_number": "+919823000222"},
    )
    assert resp.status_code == 200
    assert resp.json()["phone_number"] == "+919823000222"
    assert resp.json()["phone_verified"] is False


def test_existing_admin_retains_role_across_verification_and_unlocks_after_firebase_claims(
    app_and_client, fake_db
):
    app, client = app_and_client
    admin = make_user(
        role=UserRole.ADMIN,
        firebase_uid="uid-existing-admin",
        email="admin@nagpur.gov.in",
        email_verified=False,
        phone_verified=False,
        phone_number=None,
    )
    original_id = admin.id

    # Step 1: Unverified existing admin retains ADMIN role on /auth/me but is locked from /admin/*
    fake_db.scalar_results = [admin]
    override_auth_and_db(
        app,
        make_token(
            uid=admin.firebase_uid,
            email=admin.email,
            email_verified=False,
            phone_number=None,
        ),
        fake_db,
    )
    me_resp = client.get("/api/v1/auth/me")
    assert me_resp.status_code == 200
    assert me_resp.json()["role"] == "ADMIN"
    assert me_resp.json()["user_id"] == str(original_id)
    assert me_resp.json()["account_verified"] is False

    fake_db.scalar_results = [admin]
    blocked_admin = client.get("/api/v1/admin/users")
    assert blocked_admin.status_code == 403
    assert blocked_admin.json()["error"]["code"] == "EMAIL_VERIFICATION_REQUIRED"

    # Step 2: Admin completes Firebase email + phone OTP verification -> syncs and unlocks /admin/*
    fake_db.scalar_results = [admin, None]
    override_auth_and_db(
        app,
        make_token(
            uid=admin.firebase_uid,
            email=admin.email,
            email_verified=True,
            phone_number="+919823009999",
        ),
        fake_db,
    )
    sync_resp = client.post("/api/v1/auth/verification/sync")
    assert sync_resp.status_code == 200
    assert sync_resp.json()["role"] == "ADMIN"
    assert sync_resp.json()["user_id"] == str(original_id)
    assert sync_resp.json()["account_verified"] is True

    fake_db.scalar_results = [admin]
    fake_db.scalars_results = [[admin]]
    unlocked_admin = client.get("/api/v1/admin/users")
    assert unlocked_admin.status_code == 200
    assert unlocked_admin.json()[0]["role"] == "ADMIN"


def test_case_insensitive_duplicate_email_check_runs_via_lower_query(app_and_client, fake_db):
    app, client = app_and_client
    existing_mixed = make_user(
        firebase_uid="uid-legacy-mixed",
        email="Citizen@Nagpur.IN",
    )
    fake_db.scalar_results = [existing_mixed]
    override_auth_and_db(
        app,
        make_token(uid="uid-new-case-email", email="citizen@nagpur.in", phone_number=None),
        fake_db,
    )

    resp = client.post(
        "/api/v1/auth/register/driver",
        json={"full_name": "Case Test", "phone_number": "+919823000555"},
    )
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "EMAIL_ALREADY_EXISTS"


def test_verification_sync_recovers_after_transient_backend_unavailability_for_driver_and_admin(
    app_and_client, fake_db
):
    from sqlalchemy.exc import OperationalError

    app, client = app_and_client

    driver = make_user(
        role=UserRole.DRIVER,
        firebase_uid="uid-recover-driver",
        email="driver-recover@nagpur.in",
        email_verified=False,
        phone_verified=False,
        phone_number=None,
    )
    override_auth_and_db(
        app,
        make_token(
            uid=driver.firebase_uid,
            email=driver.email,
            email_verified=True,
            phone_number="+919823004444",
        ),
        fake_db,
    )

    class TransientFailingDb:
        def scalar(self, *_args, **_kwargs):
            raise OperationalError("SELECT 1", {}, Exception("temporary connection reset"))

    from app.db.session import get_db
    from app.core.firebase import verify_firebase_id_token

    app.dependency_overrides[get_db] = lambda: TransientFailingDb()
    transient_fail = client.post("/api/v1/auth/verification/sync")
    assert transient_fail.status_code == 503
    assert transient_fail.json()["error"]["code"] == "DATABASE_UNAVAILABLE"

    # Retry succeeds once DB/backend recovers and keeps DRIVER role intact
    app.dependency_overrides[get_db] = lambda: fake_db
    fake_db.scalar_results = [driver, None]
    retry_driver = client.post("/api/v1/auth/verification/sync")
    assert retry_driver.status_code == 200
    assert retry_driver.json()["role"] == "DRIVER"
    assert retry_driver.json()["account_verified"] is True

    # Repeat for ADMIN account recovery
    admin = make_user(
        role=UserRole.ADMIN,
        firebase_uid="uid-recover-admin",
        email="admin-recover@nagpur.gov.in",
        email_verified=True,
        phone_verified=False,
        phone_number=None,
    )
    app.dependency_overrides[verify_firebase_id_token] = lambda _raw: make_token(
        uid=admin.firebase_uid,
        email=admin.email,
        email_verified=True,
        phone_number="+919823005555",
    )
    fake_db.scalar_results = [admin, None]
    retry_admin = client.post("/api/v1/auth/verification/sync")
    assert retry_admin.status_code == 200
    assert retry_admin.json()["role"] == "ADMIN"
    assert retry_admin.json()["email_verified"] is True
    assert retry_admin.json()["phone_verified"] is True
    assert retry_admin.json()["account_verified"] is True
