"""Phase 11 Driver Experience API tests (saved locations, profile, reports, permits, RBAC)."""

import uuid
from datetime import datetime, timezone

from geoalchemy2.elements import WKTElement

from app.models.enums import (
    LegalVerificationStatus,
    ParkingCategory,
    ParkingStatus,
    PermitStatus,
    ReportStatus,
    UserRole,
)
from app.models.parking import ParkingLocation, SavedLocation
from app.models.permit import PermitApplication, PermitCategoryModel, PermitRecord
from app.models.report import AdminReview, DriverReport
from tests.conftest import FakeScalarQuerySession, make_token, make_user, override_auth_and_db


def _make_nagpur_location(
    *,
    status: ParkingStatus = ParkingStatus.AVAILABLE,
    legal_status: LegalVerificationStatus = LegalVerificationStatus.VERIFIED_LEGAL,
) -> ParkingLocation:
    now = datetime.now(timezone.utc)
    return ParkingLocation(
        id=uuid.uuid4(),
        slug="sitabuldi-central-plaza",
        name="Sitabuldi Central Plaza",
        city="Nagpur",
        state="Maharashtra",
        ward_or_locality="Sitabuldi",
        address="Variety Square, Sitabuldi",
        postal_code="440012",
        category=ParkingCategory.MULTI_LEVEL,
        latitude=21.1458,
        longitude=79.0882,
        coordinates=WKTElement("POINT(79.0882 21.1458)", srid=4326),
        legal_verification_status=legal_status,
        authority_name="NMC Parking Cell",
        is_covered=True,
        operating_hours="06:00 - 23:00",
        current_status=status,
        confidence_score=0.91,
        last_observed_at=now,
        observation_expires_at=datetime(2099, 1, 1, tzinfo=timezone.utc),
        created_at=now,
        updated_at=now,
    )


def test_saved_locations_require_authentication(app_and_client) -> None:
    _app, client = app_and_client
    res = client.get("/api/v1/parking/saved")
    assert res.status_code == 401


def test_saved_locations_reject_missing_driver_profile(app_and_client) -> None:
    app, client = app_and_client
    db = FakeScalarQuerySession(scalar_results=[None])
    override_auth_and_db(app, make_token(uid="uid-missing-prof"), db)

    res = client.get("/api/v1/parking/saved")
    assert res.status_code == 403
    assert res.json()["error"]["code"] == "PROFILE_NOT_REGISTERED"


def test_driver_can_list_save_and_remove_nagpur_locations(app_and_client) -> None:
    app, client = app_and_client
    driver = make_user(role=UserRole.DRIVER)
    loc = _make_nagpur_location()
    bookmark = SavedLocation(
        id=uuid.uuid4(),
        user_id=driver.id,
        location_id=loc.id,
        created_at=datetime.now(timezone.utc),
    )

    # 1. GET /parking/saved
    db = FakeScalarQuerySession(
        scalar_results=[driver],
        scalars_results=[[bookmark], [loc], []],
    )
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db)
    get_res = client.get("/api/v1/parking/saved")
    assert get_res.status_code == 200
    assert len(get_res.json()) == 1
    assert get_res.json()[0]["name"] == "Sitabuldi Central Plaza"

    # 2. POST /parking/saved/{id}
    db_save = FakeScalarQuerySession(
        scalar_results=[driver, loc, None],
        scalars_results=[[]],
    )
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db_save)
    post_res = client.post(f"/api/v1/parking/saved/{loc.id}")
    assert post_res.status_code == 201
    assert db_save.committed is True
    assert isinstance(db_save.added[0], SavedLocation)

    # 3. DELETE /parking/saved/{id}
    db_del = FakeScalarQuerySession(scalar_results=[driver, bookmark])
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db_del)
    del_res = client.delete(f"/api/v1/parking/saved/{loc.id}")
    assert del_res.status_code == 200
    assert db_del.committed is True
    assert bookmark in db_del.deleted


def test_driver_profile_get_and_patch_preserve_server_role(app_and_client) -> None:
    app, client = app_and_client
    driver = make_user(role=UserRole.DRIVER)
    db = FakeScalarQuerySession(scalar_results=[driver, driver, driver])
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db)

    me_res = client.get("/api/v1/auth/me")
    assert me_res.status_code == 200
    assert me_res.json()["phone_number"] == "+919800000000"
    assert me_res.json()["role"] == "DRIVER"

    patch_res = client.patch(
        "/api/v1/auth/me",
        json={"full_name": "Updated Driver Name"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["full_name"] == "Updated Driver Name"
    assert patch_res.json()["role"] == "DRIVER"

    # Verified phone numbers cannot be altered via ordinary profile PATCH without OTP
    db_phone = FakeScalarQuerySession(scalar_results=[driver, driver])
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db_phone)
    phone_block = client.patch(
        "/api/v1/auth/me",
        json={"phone_number": "+919876543210"},
    )
    assert phone_block.status_code == 400
    assert phone_block.json()["error"]["code"] == "PHONE_CHANGE_REQUIRES_OTP"

    # Reject role escalation field via ConfigDict(extra="forbid")
    db_esc = FakeScalarQuerySession(scalar_results=[driver])
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db_esc)
    esc_res = client.patch("/api/v1/auth/me", json={"role": "ADMIN"})
    assert esc_res.status_code == 422


def test_driver_report_history_includes_location_and_review_notes(app_and_client) -> None:
    app, client = app_and_client
    driver = make_user(role=UserRole.DRIVER)
    loc = _make_nagpur_location()
    now = datetime.now(timezone.utc)
    rpt = DriverReport(
        id=uuid.uuid4(),
        location_id=loc.id,
        reporter_user_id=driver.id,
        category="Bay count mismatch",
        description="Two bays blocked for cable repair.",
        status=ReportStatus.UNDER_REVIEW,
        created_at=now,
        updated_at=now,
    )
    review = AdminReview(
        id=uuid.uuid4(),
        report_id=rpt.id,
        reviewer_user_id=uuid.uuid4(),
        decision_status=ReportStatus.UNDER_REVIEW,
        review_notes="Dispatched ward inspector to verify Sitabuldi bays.",
        reviewed_at=now,
    )
    db = FakeScalarQuerySession(
        scalar_results=[driver],
        scalars_results=[[rpt], [loc], [review]],
    )
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db)

    res = client.get("/api/v1/reports/me")
    assert res.status_code == 200
    body = res.json()
    assert len(body) == 1
    assert body[0]["location_name"] == "Sitabuldi Central Plaza"
    assert body[0]["ward_or_locality"] == "Sitabuldi"
    assert body[0]["auto_modified_availability"] is False
    assert "Dispatched ward inspector" in body[0]["latest_review_notes"]


def test_driver_permit_categories_applications_and_submission(app_and_client) -> None:
    app, client = app_and_client
    driver = make_user(role=UserRole.DRIVER)
    cat = PermitCategoryModel(
        id=uuid.uuid4(),
        code="RESIDENTIAL",
        name="Residential Ward Pass",
        description="Nagpur residential street parking permit category.",
        eligibility_notes="Requires Nagpur ward address proof.",
        is_active=True,
    )

    # 1. GET /permits/categories (public)
    db_cats = FakeScalarQuerySession(scalars_results=[[cat]])
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db_cats)
    cats_res = client.get("/api/v1/permits/categories")
    assert cats_res.status_code == 200
    assert cats_res.json()[0]["name"] == "Residential Ward Pass"

    # 2. POST /permits/applications
    db_submit = FakeScalarQuerySession(scalar_results=[driver, cat])
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db_submit)
    submit_res = client.post(
        "/api/v1/permits/applications",
        json={
            "category_id": str(cat.id),
            "vehicle_registration": "mh31ab1234",
            "vehicle_type": "FOUR_WHEELER",
            "supporting_notes": "Dharampeth ward residence",
        },
    )
    assert submit_res.status_code == 201
    app_out = submit_res.json()
    assert app_out["vehicle_registration"] == "MH31AB1234"
    assert app_out["status"] == "PENDING"
    assert app_out["category_name"] == "Residential Ward Pass"

    # 3. GET /permits/applications/me
    now = datetime.now(timezone.utc)
    stored_app = PermitApplication(
        id=uuid.uuid4(),
        user_id=driver.id,
        category_id=cat.id,
        vehicle_registration="MH31AB1234",
        supporting_notes="[FOUR_WHEELER] Dharampeth ward residence",
        status=PermitStatus.PENDING,
        submitted_at=now,
        updated_at=now,
    )
    db_apps = FakeScalarQuerySession(
        scalar_results=[driver],
        scalars_results=[[stored_app], [cat]],
    )
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db_apps)
    apps_res = client.get("/api/v1/permits/applications/me")
    assert apps_res.status_code == 200
    assert len(apps_res.json()) == 1
    assert apps_res.json()[0]["status"] == "PENDING"


def test_driver_cannot_access_admin_inventory_or_governance(app_and_client) -> None:
    app, client = app_and_client
    driver = make_user(role=UserRole.DRIVER)
    db = FakeScalarQuerySession(scalar_results=[driver])
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), db)

    res = client.get("/api/v1/admin/employees")
    assert res.status_code == 403
