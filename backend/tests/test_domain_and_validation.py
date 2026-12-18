"""Tests for parking domain invariants, status protection, space ownership, slot bounds, and Nagpur bounds."""

import uuid
from datetime import datetime, timedelta, timezone

import pytest
from pydantic import ValidationError

from app.models.enums import (
    EmployeeVerificationStatus,
    LegalVerificationStatus,
    ParkingCategory,
    ParkingStatus,
    UserRole,
    VehicleType,
)
from app.models.parking import AvailabilityObservation, ParkingLocation, ParkingSpace
from app.schemas.parking import ObservationCreate, ParkingLocationCreate
from app.schemas.report import DriverReportCreate
from app.services.parking_logic import (
    can_citizen_report_set_available,
    is_within_nagpur_bounds,
    resolve_effective_parking_status,
)
from tests.conftest import make_token, make_user, override_auth_and_db


def _make_location(
    *,
    location_id: uuid.UUID | None = None,
    legal_status: LegalVerificationStatus = LegalVerificationStatus.VERIFIED_LEGAL,
    current_status: ParkingStatus = ParkingStatus.UNKNOWN,
    confidence_score: float | None = None,
    last_observed_at: datetime | None = None,
    observation_expires_at: datetime | None = None,
) -> ParkingLocation:
    return ParkingLocation(
        id=location_id or uuid.uuid4(),
        slug="sitabuldi-survey-zone",
        name="Sitabuldi Zone Placeholder",
        city="Nagpur",
        state="Maharashtra",
        ward_or_locality="Sitabuldi",
        address="Sitabuldi Main Rd, Nagpur",
        postal_code="440012",
        category=ParkingCategory.ON_STREET_CURB,
        latitude=21.1458,
        longitude=79.0882,
        coordinates="POINT(79.0882 21.1458)",
        legal_verification_status=legal_status,
        is_covered=False,
        current_status=current_status,
        confidence_score=confidence_score,
        last_observed_at=last_observed_at,
        observation_expires_at=observation_expires_at,
    )


def _make_space(
    *,
    location_id: uuid.UUID,
    space_id: uuid.UUID | None = None,
    total_slots: int = 10,
    available_slots: int | None = None,
    status: ParkingStatus = ParkingStatus.UNKNOWN,
    confidence_score: float | None = None,
    last_observed_at: datetime | None = None,
    observation_expires_at: datetime | None = None,
) -> ParkingSpace:
    return ParkingSpace(
        id=space_id or uuid.uuid4(),
        location_id=location_id,
        space_code="SP-4W-01",
        vehicle_type=VehicleType.FOUR_WHEELER,
        total_slots=total_slots,
        available_slots=available_slots,
        status=status,
        confidence_score=confidence_score,
        last_observed_at=last_observed_at,
        observation_expires_at=observation_expires_at,
    )


def test_exact_five_parking_states_defined():
    assert {status.value for status in ParkingStatus} == {
        "AVAILABLE",
        "OCCUPIED",
        "UNKNOWN",
        "NOT_ALLOWED",
        "TEMPORARILY_CLAIMED",
    }


def test_fresh_available_observation_produces_available_when_legally_permitted(
    app_and_client, fake_db
):
    """Scenario 1 & 8: Fresh AVAILABLE works when VERIFIED_LEGAL, stays UNKNOWN when UNVERIFIED."""
    now = datetime.now(timezone.utc)
    future = now + timedelta(minutes=15)

    assert (
        resolve_effective_parking_status(
            ParkingStatus.AVAILABLE,
            now,
            future,
            legal_verification_status=LegalVerificationStatus.VERIFIED_LEGAL,
            now=now,
        )
        == ParkingStatus.AVAILABLE
    )
    assert (
        resolve_effective_parking_status(
            ParkingStatus.AVAILABLE,
            now,
            future,
            legal_verification_status=LegalVerificationStatus.UNVERIFIED,
            now=now,
        )
        == ParkingStatus.UNKNOWN
    )

    # Full endpoint check on a VERIFIED_LEGAL Nagpur zone
    app, client = app_and_client
    warden = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    zone = _make_location(legal_status=LegalVerificationStatus.VERIFIED_LEGAL)
    fake_db.scalar_results = [warden, zone]
    fake_db.scalars_results = [[]]
    override_auth_and_db(app, make_token(uid=warden.firebase_uid), fake_db)

    resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "observed_status": "AVAILABLE",
            "available_slots_count": 4,
            "confidence_score": 0.91,
            "source_type": "GOV_WARDEN",
        },
    )
    assert resp.status_code == 201
    assert resp.json()["effective_status"] == "AVAILABLE"
    assert zone.current_status == ParkingStatus.AVAILABLE


def test_expired_and_missing_observations_become_unknown_never_available(
    app_and_client, fake_db
):
    """Scenarios 2 & 3: Expired and missing observations evaluate to UNKNOWN on both locations & spaces."""
    now = datetime.now(timezone.utc)
    past = now - timedelta(minutes=20)
    expired = now - timedelta(minutes=5)
    future = now + timedelta(minutes=10)

    assert (
        resolve_effective_parking_status(
            ParkingStatus.AVAILABLE,
            past,
            expired,
            legal_verification_status=LegalVerificationStatus.VERIFIED_LEGAL,
            now=now,
        )
        == ParkingStatus.UNKNOWN
    )
    assert (
        resolve_effective_parking_status(
            ParkingStatus.OCCUPIED,
            past,
            expired,
            legal_verification_status=LegalVerificationStatus.VERIFIED_LEGAL,
            now=now,
        )
        == ParkingStatus.UNKNOWN
    )
    assert resolve_effective_parking_status(ParkingStatus.AVAILABLE, None, None, now=now) == ParkingStatus.UNKNOWN
    assert resolve_effective_parking_status(ParkingStatus.AVAILABLE, now, future, now=now) == ParkingStatus.AVAILABLE

    # Read-time endpoint masks stale space availability and slot counts
    app, client = app_and_client
    stale_zone = _make_location(
        legal_status=LegalVerificationStatus.VERIFIED_LEGAL,
        current_status=ParkingStatus.AVAILABLE,
        confidence_score=0.95,
        last_observed_at=past,
        observation_expires_at=expired,
    )
    stale_space = _make_space(
        location_id=stale_zone.id,
        total_slots=8,
        available_slots=6,
        status=ParkingStatus.AVAILABLE,
        confidence_score=0.92,
        last_observed_at=past,
        observation_expires_at=expired,
    )
    fake_db.scalar_results = [stale_zone]
    fake_db.scalars_results = [[stale_space]]
    override_auth_and_db(app, make_token(), fake_db)

    detail_resp = client.get(f"/api/v1/parking/zones/{stale_zone.id}")
    assert detail_resp.status_code == 200
    body = detail_resp.json()
    assert body["effective_status"] == "UNKNOWN"
    assert body["is_stale"] is True
    assert body["confidence_score"] == 0.95  # confidence remains separate from freshness/status
    assert body["spaces"][0]["effective_status"] == "UNKNOWN"
    assert body["spaces"][0]["available_slots"] is None


def test_not_allowed_cannot_be_overwritten_by_available_observation(app_and_client, fake_db):
    """Scenario 4: Operational NOT_ALLOWED is protected against ordinary AVAILABLE observations."""
    app, client = app_and_client
    warden = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    zone = _make_location(
        legal_status=LegalVerificationStatus.VERIFIED_LEGAL,
        current_status=ParkingStatus.NOT_ALLOWED,
    )
    fake_db.scalar_results = [warden, zone]
    fake_db.scalars_results = [[]]
    override_auth_and_db(app, make_token(uid=warden.firebase_uid), fake_db)

    resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "observed_status": "AVAILABLE",
            "confidence_score": 0.85,
            "source_type": "GOV_WARDEN",
        },
    )
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "NOT_ALLOWED_PROTECTED"
    assert zone.current_status == ParkingStatus.NOT_ALLOWED
    assert not any(isinstance(obj, AvailabilityObservation) for obj in fake_db.added)


def test_temporarily_claimed_cannot_be_overwritten_by_available_observation(
    app_and_client, fake_db
):
    """Scenario 5: TEMPORARILY_CLAIMED (operational & legal) cannot be overwritten by ordinary AVAILABLE."""
    app, client = app_and_client
    warden = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    zone = _make_location(
        legal_status=LegalVerificationStatus.TEMPORARILY_CLAIMED,
        current_status=ParkingStatus.TEMPORARILY_CLAIMED,
    )
    fake_db.scalar_results = [warden, zone]
    fake_db.scalars_results = [[]]
    override_auth_and_db(app, make_token(uid=warden.firebase_uid), fake_db)

    resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "observed_status": "AVAILABLE",
            "confidence_score": 0.90,
            "source_type": "GOV_WARDEN",
        },
    )
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] in (
        "TEMPORARY_CLAIM_PROTECTED",
        "TEMPORARILY_CLAIMED_PROTECTED",
    )
    assert zone.current_status == ParkingStatus.TEMPORARILY_CLAIMED
    assert not any(isinstance(obj, AvailabilityObservation) for obj in fake_db.added)


def test_restricted_no_parking_legal_status_is_respected(app_and_client, fake_db):
    """Scenario 6: RESTRICTED_NO_PARKING resolves to NOT_ALLOWED and blocks AVAILABLE observations."""
    now = datetime.now(timezone.utc)
    future = now + timedelta(minutes=15)
    assert (
        resolve_effective_parking_status(
            ParkingStatus.AVAILABLE,
            now,
            future,
            legal_verification_status=LegalVerificationStatus.RESTRICTED_NO_PARKING,
            now=now,
        )
        == ParkingStatus.NOT_ALLOWED
    )

    app, client = app_and_client
    admin = make_user(role=UserRole.ADMIN)
    zone = _make_location(
        legal_status=LegalVerificationStatus.RESTRICTED_NO_PARKING,
        current_status=ParkingStatus.UNKNOWN,
    )
    fake_db.scalar_results = [admin, zone]
    fake_db.scalars_results = [[]]
    override_auth_and_db(app, make_token(uid=admin.firebase_uid), fake_db)

    resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "observed_status": "AVAILABLE",
            "confidence_score": 0.99,
            "source_type": "ADMIN_MANUAL",
        },
    )
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "LEGAL_RESTRICTION_PROTECTED"
    assert not any(isinstance(obj, AvailabilityObservation) for obj in fake_db.added)


def test_space_level_observation_updates_only_intended_space(app_and_client, fake_db):
    """Scenario 7: Space-level observation updates selected space without overwriting parent location."""
    app, client = app_and_client
    warden = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    prior_time = datetime.now(timezone.utc) - timedelta(hours=2)
    prior_expiry = prior_time + timedelta(minutes=15)
    zone = _make_location(
        legal_status=LegalVerificationStatus.VERIFIED_LEGAL,
        current_status=ParkingStatus.OCCUPIED,
        confidence_score=0.40,
        last_observed_at=prior_time,
        observation_expires_at=prior_expiry,
    )
    space = _make_space(location_id=zone.id, total_slots=12, status=ParkingStatus.UNKNOWN)

    # DB scalars order: get_current_principal(User), location, target_space
    fake_db.scalar_results = [warden, zone, space]
    override_auth_and_db(app, make_token(uid=warden.firebase_uid), fake_db)

    resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "space_id": str(space.id),
            "observed_status": "AVAILABLE",
            "available_slots_count": 5,
            "confidence_score": 0.87,
            "source_type": "GOV_WARDEN",
        },
    )
    assert resp.status_code == 201
    assert space.status == ParkingStatus.AVAILABLE
    assert space.available_slots == 5
    assert space.confidence_score == 0.87
    # Parent location MUST remain untouched by an individual space observation
    assert zone.current_status == ParkingStatus.OCCUPIED
    assert zone.confidence_score == 0.40
    assert zone.last_observed_at == prior_time


def test_space_belonging_to_another_location_is_rejected(app_and_client, fake_db):
    """Scenario 8: Space from a different location fails with 400 and writes no observation."""
    app, client = app_and_client
    warden = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    zone_a = _make_location(legal_status=LegalVerificationStatus.VERIFIED_LEGAL)
    zone_b_id = uuid.uuid4()
    foreign_space = _make_space(location_id=zone_b_id, total_slots=10)

    fake_db.scalar_results = [warden, zone_a, foreign_space]
    override_auth_and_db(app, make_token(uid=warden.firebase_uid), fake_db)

    resp = client.post(
        f"/api/v1/parking/zones/{zone_a.id}/observations",
        json={
            "space_id": str(foreign_space.id),
            "observed_status": "AVAILABLE",
            "available_slots_count": 3,
            "confidence_score": 0.8,
            "source_type": "GOV_WARDEN",
        },
    )
    assert resp.status_code == 400
    assert resp.json()["error"]["code"] == "SPACE_LOCATION_MISMATCH"
    assert not any(isinstance(obj, AvailabilityObservation) for obj in fake_db.added)


def test_available_slots_greater_than_total_slots_rejected(app_and_client, fake_db):
    """Scenario 9: available_slots_count > total_slots (and negative counts) are rejected."""
    app, client = app_and_client
    warden = make_user(
        role=UserRole.GOV_EMPLOYEE,
        verification_status=EmployeeVerificationStatus.VERIFIED,
    )
    zone = _make_location(legal_status=LegalVerificationStatus.VERIFIED_LEGAL)
    space = _make_space(location_id=zone.id, total_slots=6)

    fake_db.scalar_results = [warden, zone, space]
    override_auth_and_db(app, make_token(uid=warden.firebase_uid), fake_db)

    over_resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "space_id": str(space.id),
            "observed_status": "AVAILABLE",
            "available_slots_count": 9,
            "confidence_score": 0.8,
            "source_type": "GOV_WARDEN",
        },
    )
    assert over_resp.status_code == 400
    assert over_resp.json()["error"]["code"] == "INVALID_AVAILABLE_SLOTS"
    assert not any(isinstance(obj, AvailabilityObservation) for obj in fake_db.added)

    # Negative count rejected by Pydantic validation (422)
    fake_db.scalar_results = [warden]
    neg_resp = client.post(
        f"/api/v1/parking/zones/{zone.id}/observations",
        json={
            "space_id": str(space.id),
            "observed_status": "AVAILABLE",
            "available_slots_count": -1,
            "confidence_score": 0.8,
            "source_type": "GOV_WARDEN",
        },
    )
    assert neg_resp.status_code == 422


def test_confidence_stored_separately_and_independent_of_status():
    """Scenario 15: Confidence is bounded [0.0, 1.0] and remains independent of ParkingStatus."""
    now = datetime.now(timezone.utc)
    future = now + timedelta(minutes=10)
    expired = now - timedelta(minutes=1)

    obs_low_conf_avail = ObservationCreate(
        observed_status=ParkingStatus.AVAILABLE,
        available_slots_count=2,
        confidence_score=0.25,
        source_type="GOV_WARDEN",
    )
    obs_high_conf_unknown = ObservationCreate(
        observed_status=ParkingStatus.UNKNOWN,
        confidence_score=0.95,
        source_type="ADMIN_MANUAL",
    )
    assert obs_low_conf_avail.observed_status == ParkingStatus.AVAILABLE
    assert obs_low_conf_avail.confidence_score == 0.25
    assert obs_high_conf_unknown.observed_status == ParkingStatus.UNKNOWN
    assert obs_high_conf_unknown.confidence_score == 0.95

    assert resolve_effective_parking_status(ParkingStatus.AVAILABLE, now, expired, now=now) == ParkingStatus.UNKNOWN
    assert resolve_effective_parking_status(ParkingStatus.AVAILABLE, now, future, now=now) == ParkingStatus.AVAILABLE

    with pytest.raises(ValidationError):
        ObservationCreate(
            observed_status=ParkingStatus.AVAILABLE,
            confidence_score=1.5,
            source_type="GOV_WARDEN",
        )


def test_citizen_report_source_cannot_record_observation_or_prove_available():
    assert can_citizen_report_set_available() is False
    with pytest.raises(ValidationError):
        ObservationCreate(
            observed_status=ParkingStatus.AVAILABLE,
            confidence_score=0.9,
            source_type="CITIZEN_REPORT",
        )


def test_driver_report_submission_does_not_mutate_availability_or_create_observations(
    app_and_client, fake_db
):
    """Scenarios 10 & 11: Driver reports stay PENDING, never mutate zone status, never insert observations."""
    app, client = app_and_client
    driver = make_user()
    zone = _make_location(
        legal_status=LegalVerificationStatus.VERIFIED_LEGAL,
        current_status=ParkingStatus.UNKNOWN,
    )
    fake_db.scalar_results = [driver, zone]
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), fake_db)

    resp = client.post(
        "/api/v1/reports",
        json={
            "location_id": str(zone.id),
            "category": "Space appears vacant",
            "claimed_condition": "AVAILABLE",
            "description": "Looks open on west curb.",
            "reporter_latitude": 21.1458,
            "reporter_longitude": 79.0882,
        },
    )
    assert resp.status_code == 201
    body = resp.json()
    assert body["status"] == "PENDING"
    assert body["auto_modified_availability"] is False
    assert zone.current_status == ParkingStatus.UNKNOWN
    assert not any(isinstance(obj, AvailabilityObservation) for obj in fake_db.added)


def test_incomplete_reporter_coordinate_pairs_are_rejected(app_and_client, fake_db):
    """Scenario 12: Latitude-only or longitude-only reporter payloads are rejected (422)."""
    zone_id = uuid.uuid4()

    with pytest.raises(ValidationError):
        DriverReportCreate(
            location_id=zone_id,
            category="Curb blockage",
            reporter_latitude=21.1458,
        )

    with pytest.raises(ValidationError):
        DriverReportCreate(
            location_id=zone_id,
            category="Curb blockage",
            reporter_longitude=79.0882,
        )

    # Valid omitted pair succeeds schema validation
    omitted = DriverReportCreate(location_id=zone_id, category="Curb blockage")
    assert omitted.reporter_latitude is None and omitted.reporter_longitude is None

    # Endpoint rejection check
    app, client = app_and_client
    driver = make_user()
    fake_db.scalar_results = [driver]
    override_auth_and_db(app, make_token(uid=driver.firebase_uid), fake_db)

    resp = client.post(
        "/api/v1/reports",
        json={
            "location_id": str(zone_id),
            "category": "Curb blockage",
            "reporter_latitude": 21.1458,
        },
    )
    assert resp.status_code == 422
    assert resp.json()["error"]["code"] == "VALIDATION_ERROR"


def test_nagpur_bounds_accept_nagpur_and_reject_bengaluru():
    assert is_within_nagpur_bounds(21.1458, 79.0882) is True
    assert is_within_nagpur_bounds(12.9716, 77.5946) is False

    valid_payload = ParkingLocationCreate(
        slug="dharampeth-test-zone",
        name="Dharampeth Test Zone",
        ward_or_locality="Dharampeth",
        address="West High Court Rd, Nagpur",
        postal_code="440010",
        category=ParkingCategory.OFF_STREET_LOT,
        latitude=21.1410,
        longitude=79.0610,
    )
    assert valid_payload.city == "Nagpur"

    with pytest.raises(ValidationError):
        ParkingLocationCreate(
            slug="church-st-bengaluru",
            name="Church St Bay",
            city="Bengaluru",
            ward_or_locality="Shanthala Nagar",
            address="Church St, Bengaluru",
            postal_code="560001",
            category=ParkingCategory.ON_STREET_CURB,
            latitude=12.9716,
            longitude=77.5946,
        )
