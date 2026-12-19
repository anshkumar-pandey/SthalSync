# SthalSync API v1 Contract Documentation

**Base Path:** `/api/v1`
**City Scope:** Strictly Nagpur, Maharashtra, India (`20.95..21.30° N`, `78.90..79.25° E`)
**Authentication:** `Authorization: Bearer <Firebase_ID_Token>` verified server-side via Firebase Admin SDK (`check_revoked=True`).
**Error Envelope:**
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "path": "/api/v1/...",
    "details": []
  }
}
```

## 1. Health & Readiness
- `GET /api/v1/health` — Public. Returns service version, city metadata (`Nagpur`), and boolean readiness flags (`firebase_configured`, `database_configured`) without exposing secrets.

## 2. Authentication & Current User
> Public Admin registration is disabled. Frontend-supplied role fields are strictly rejected (`extra="forbid"`).

- `GET /api/v1/auth/me` — Authenticated (`DRIVER` | `GOV_EMPLOYEE` | `ADMIN`). Returns server-verified `AuthenticatedPrincipal` including DB-backed `role` and `employee_verification_status`.
- `PATCH /api/v1/auth/me` — Authenticated, rate-limited. Updates editable profile fields (`full_name`, `phone_number`) only.
- `POST /api/v1/auth/register/driver` — Valid Firebase Bearer token required. Creates DB user strictly with `role = DRIVER`. Returns `201`.
- `POST /api/v1/auth/register/employee` — Valid Firebase Bearer token + admin-issued single-use `invite_code` + identity consent acknowledgement required. Creates DB user with `role = GOV_EMPLOYEE` and `employee_verification_status = PENDING_APPROVAL`. Locked out of operational endpoints until Admin approves.

## 3. Parking Discovery, Detail & Observations
> Allowed parking states: `AVAILABLE`, `OCCUPIED`, `UNKNOWN`, `NOT_ALLOWED`, `TEMPORARILY_CLAIMED`.
> Read-time status precedence: `RESTRICTED_NO_PARKING` / `NOT_ALLOWED` -> `NOT_ALLOWED`; `TEMPORARILY_CLAIMED` -> `TEMPORARILY_CLAIMED`; missing/expired telemetry -> `UNKNOWN` (never `AVAILABLE`); `UNVERIFIED` locations cannot present `AVAILABLE` (`UNKNOWN`). `confidence_score` (`0.0..1.0`) is always returned separately from state.

- `GET /api/v1/parking/zones` — Query params: `locality`, `category`, `status`, `covered`. Returns Nagpur zones with computed `effective_status` and `is_stale`.
- `GET /api/v1/parking/zones/{location_id}` — Detailed zone view including per-vehicle `spaces[]`, legal verification status, and observation expiry.
- `GET /api/v1/parking/saved` — Authenticated. Lists persistent Nagpur parking locations bookmarked by `principal.user_id`.
- `POST /api/v1/parking/saved/{location_id}` — Authenticated, rate-limited. Saves a Nagpur parking location bookmark idempotently; returns `201` with `ParkingLocationOut`.
- `DELETE /api/v1/parking/saved/{location_id}` — Authenticated, rate-limited. Removes a saved Nagpur parking location bookmark (`404` if not saved).
- `POST /api/v1/parking/zones/{location_id}/observations` — RBAC: `GOV_EMPLOYEE (VERIFIED)` allowed `GOV_WARDEN` only; `ADMIN` allowed `ADMIN_MANUAL` and `AUTHORIZED_SENSOR`. Validates space ownership (`space_id`), capacity bounds (`0 <= available_slots_count <= total_slots`), and protects `NOT_ALLOWED`/`TEMPORARILY_CLAIMED`/`RESTRICTED_NO_PARKING`. Space-level observations update only the target space without overwriting parent location status.

## 4. Driver Reports
> Citizen reports NEVER automatically mark parking `AVAILABLE` or mutate live availability (`auto_modified_availability = false`).

- `POST /api/v1/reports` — Authenticated, rate-limited. Validates Nagpur GPS bounds; `reporter_latitude` and `reporter_longitude` must either both be provided or both omitted. Queues report as `PENDING`.
- `GET /api/v1/reports/me` — Authenticated. Lists reports created by the signed-in user including `location_name`, `ward_or_locality`, and latest `AdminReview` (`latest_review_notes`, `reviewed_at`).

## 5. Permits
- `GET /api/v1/permits/categories` — Lists active Nagpur permit categories.
- `GET /api/v1/permits/me` — Authenticated. Returns issued permits belonging to `principal.user_id` with `category_name`.
- `GET /api/v1/permits/applications/me` — Authenticated. Returns permit applications submitted by `principal.user_id` with `status`, `category_name`, and `review_notes`.
- `POST /api/v1/permits/applications` — Authenticated, rate-limited. Queues a permit application in `PENDING` state and returns `PermitApplicationOut`.

## 6. Administrative Review, Verification & Analytics
- `POST /api/v1/admin/zones` — RBAC: `GOV_EMPLOYEE (VERIFIED)` or `ADMIN`. Enforces `city == "Nagpur"`, Nagpur lat/lng bounds, and `440xxx` postal code. New zones initialize as `UNVERIFIED` / `UNKNOWN`. Writes `AuditLog`.
- `POST /api/v1/admin/reports/{report_id}/decision` — RBAC: `GOV_EMPLOYEE (VERIFIED)` or `ADMIN`. Logs an `AdminReview` (`UNDER_REVIEW`, `VERIFIED`, `REJECTED`, `RESOLVED`) + `AuditLog` without mutating parking availability.
- `POST /api/v1/admin/employees/invites` — RBAC: `ADMIN` only. Issues a hashed single-use employee invitation code + `AuditLog`.
- `POST /api/v1/admin/employees/{user_id}/decision` — RBAC: `ADMIN` only. Transitions pending employee verification to `VERIFIED` or `REJECTED` + `AuditLog`.
- `GET /api/v1/admin/analytics/summary` — RBAC: `GOV_EMPLOYEE (VERIFIED)` or `ADMIN`. Computes Nagpur freshness (`fresh_zones` vs `stale_or_unknown_zones`) and utilisation metrics.
