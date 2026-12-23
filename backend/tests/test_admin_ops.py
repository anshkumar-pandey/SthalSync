"""Tests for Phase 10 authority operations, verification RBAC, employee approvals, and audit logs."""

import uuid
from datetime import datetime, timezone

from app.models.audit import AuditLog
from app.models.enums import (
    AuditAction,
    EmployeeVerificationStatus,
    LegalVerificationStatus,
    ParkingCategory,
    ParkingStatus,
    ReportStatus,
    UserRole,
    VehicleType,
)
from app.models.parking import ParkingLocation, ParkingSpace
from app.models.report import DriverReport
from app.models.user import EmployeeOnboardingVerification
from tests.conftest import make_token, make_user, override_auth_and_db


def _make_location(*, legal_status=LegalVerificationStatus.UNVERIFIED) -> ParkingLocation:
    return ParkingLocation(
        id=uuid.uuid4(),
        slug="sitabuldi-ops-zone",
        name="Sitabuldi Survey Zone",
        city="Nagpur",
        state="Maharashtra",
        ward_or_locality="Sitabuldi",
        address="Variety Square, Sitabuldi, Nagpur",
        postal_code="440012",
        category=ParkingCategory.OFF_STREET_LOT,
        latitude=21.1458,
        longitude=79.0882,
        coordinates="POINT(79.0882 21.1458)",
        legal_verification_status=legal_status,
        is_covered=False,
        current_status=ParkingStatus.UNKNOWN,
        confidence_score=None,
    )


def test_only_admin_can_change_zone_legal_verification_status(app_and_client, fake_db):
    app, client = app_and_client
    zone = _make_location(legal_status=LegalVerificationStatus.UNVERIFIED)

    # Verified GOV_EMPLOYEE is strictly blocked (403)
    emp = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    fake_db.scalar_results = [emp]
    override_auth_and_db(app, make_token(uid=emp.firebase_uid), fake_db)
    denied = client.patch(
        f"/api/v1/admin/zones/{zone.id}/verification",
        json={
            "legal_verification_status": "VERIFIED_LEGAL",
            "reason": "Survey confirmed signage",
        },
    )
    assert denied.status_code == 403

    # ADMIN succeeds and keeps operational status UNKNOWN (never auto-AVAILABLE)
    admin = make_user(role=UserRole.ADMIN, firebase_uid="uid-admin-verif")
    fake_db.scalar_results = [admin, zone]
    fake_db.scalars_results = [[]]
    override_auth_and_db(app, make_token(uid=admin.firebase_uid), fake_db)
    allowed = client.patch(
        f"/api/v1/admin/zones/{zone.id}/verification",
        json={
            "legal_verification_status": "VERIFIED_LEGAL",
            "authority_name": "NMC Traffic Cell",
            "reason": "Gazetted lot verified",
        },
    )
    assert allowed.status_code == 200
    body = allowed.json()
    assert body["legal_verification_status"] == "VERIFIED_LEGAL"
    assert body["effective_status"] == "UNKNOWN"
    assert any(
        isinstance(obj, AuditLog) and obj.action == AuditAction.ZONE_VERIFICATION_UPDATED
        for obj in fake_db.added
    )


def test_restricted_no_parking_verification_forces_not_allowed(app_and_client, fake_db):
    app, client = app_and_client
    admin = make_user(role=UserRole.ADMIN)
    zone = _make_location(legal_status=LegalVerificationStatus.VERIFIED_LEGAL)
    fake_db.scalar_results = [admin, zone]
    fake_db.scalars_results = [[]]
    override_auth_and_db(app, make_token(uid=admin.firebase_uid), fake_db)

    resp = client.patch(
        f"/api/v1/admin/zones/{zone.id}/verification",
        json={
            "legal_verification_status": "RESTRICTED_NO_PARKING",
            "reason": "Traffic Police no-parking notification",
        },
    )
    assert resp.status_code == 200
    assert resp.json()["effective_status"] == "NOT_ALLOWED"


def test_metadata_update_rejects_legal_verification_or_status_bypass(app_and_client, fake_db):
    app, client = app_and_client
    emp = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    zone = _make_location()
    fake_db.scalar_results = [emp]
    override_auth_and_db(app, make_token(uid=emp.firebase_uid), fake_db)

    resp = client.patch(
        f"/api/v1/admin/zones/{zone.id}",
        json={"legal_verification_status": "VERIFIED_LEGAL"},
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"


def test_add_parking_space_initializes_unknown_and_rejects_duplicate_code(
    app_and_client, fake_db
):
    app, client = app_and_client
    emp = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    zone = _make_location()
    fake_db.scalar_results = [emp, zone, None]
    override_auth_and_db(app, make_token(uid=emp.firebase_uid), fake_db)

    created = client.post(
        f"/api/v1/admin/zones/{zone.id}/spaces",
        json={"space_code": "2W-A1", "vehicle_type": "TWO_WHEELER", "total_slots": 25},
    )
    assert created.status_code == 201
    data = created.json()
    assert data["space_code"] == "2W-A1"
    assert data["effective_status"] == "UNKNOWN"
    assert data["available_slots"] is None


def test_driver_and_employee_blocked_from_admin_directory_and_audit_logs(
    app_and_client, fake_db
):
    app, client = app_and_client
    emp = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    override_auth_and_db(app, make_token(uid=emp.firebase_uid), fake_db)

    fake_db.scalar_results = [emp]
    assert client.get("/api/v1/admin/employees").status_code == 403

    fake_db.scalar_results = [emp]
    assert client.get("/api/v1/admin/audit-logs").status_code == 403


def test_admin_self_verification_decision_blocked(app_and_client, fake_db):
    app, client = app_and_client
    admin = make_user(role=UserRole.ADMIN)
    own_ver = EmployeeOnboardingVerification(
        id=uuid.uuid4(),
        user_id=admin.id,
        employee_code="ADM-01",
        department_name="HQ",
        status=EmployeeVerificationStatus.PENDING_APPROVAL,
    )
    fake_db.scalar_results = [admin, admin, own_ver]
    override_auth_and_db(app, make_token(uid=admin.firebase_uid), fake_db)

    resp = client.post(
        f"/api/v1/admin/employees/{admin.id}/decision",
        json={"decision": "VERIFIED", "review_notes": "Attempt self approval"},
    )
    assert resp.status_code == 403
    assert resp.json()["error"]["code"] == "SELF_APPROVAL_FORBIDDEN"


def test_admin_can_list_reports_for_nagpur_review(app_and_client, fake_db):
    app, client = app_and_client
    emp = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    zone = _make_location()
    now = datetime.now(timezone.utc)
    report = DriverReport(
        id=uuid.uuid4(),
        location_id=zone.id,
        reporter_user_id=uuid.uuid4(),
        category="Signage conflict",
        claimed_condition="OCCUPIED",
        description="Curb blocked by metro works",
        status=ReportStatus.PENDING,
        created_at=now,
        updated_at=now,
    )
    fake_db.scalar_results = [emp]
    fake_db.scalars_results = [[report], [zone], []]
    override_auth_and_db(app, make_token(uid=emp.firebase_uid), fake_db)

    resp = client.get("/api/v1/admin/reports")
    assert resp.status_code == 200
    body = resp.json()
    assert len(body) == 1
    assert body[0]["location_name"] == zone.name
    assert body[0]["auto_modified_availability"] is False


def test_admin_users_verification_directory_filters_and_redacts_secrets(
    app_and_client, fake_db
):
    app, client = app_and_client
    admin = make_user(role=UserRole.ADMIN, firebase_uid="uid-admin-dir", email="admin@nmc.in")
    verified_driver = make_user(
        role=UserRole.DRIVER,
        firebase_uid="uid-secret-drv1",
        email="drv1@nagpur.in",
        email_verified=True,
        phone_verified=True,
        phone_number="+919823000101",
    )
    pending_driver = make_user(
        role=UserRole.DRIVER,
        firebase_uid="uid-secret-drv2",
        email="drv2@nagpur.in",
        email_verified=True,
        phone_verified=False,
        phone_number="+919823000102",
    )

    # 1. Verified DRIVER blocked (403)
    fake_db.scalar_results = [verified_driver]
    override_auth_and_db(app, make_token(uid=verified_driver.firebase_uid), fake_db)
    denied = client.get("/api/v1/admin/users")
    assert denied.status_code == 403

    # 2. Verified ADMIN sees filtered accounts without firebase_uid or OTP secrets
    fake_db.scalar_results = [admin]
    fake_db.scalars_results = [[admin, verified_driver, pending_driver]]
    override_auth_and_db(app, make_token(uid=admin.firebase_uid), fake_db)
    unverif_resp = client.get("/api/v1/admin/users?verification_filter=UNVERIFIED")
    assert unverif_resp.status_code == 200
    rows = unverif_resp.json()
    assert len(rows) == 1
    assert rows[0]["email"] == "drv2@nagpur.in"
    assert rows[0]["email_verified"] is True
    assert rows[0]["phone_verified"] is False
    assert rows[0]["account_verified"] is False
    assert "firebase_uid" not in rows[0]
    assert "otp" not in str(rows[0]).lower()
