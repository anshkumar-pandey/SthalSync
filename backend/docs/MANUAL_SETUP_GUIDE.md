# SthalSync Phase 8A — Manual Configuration Checkpoints (₹0 Free Tier Only)

**Financial Guardrail:** Stop immediately if any dashboard screen requests credit/debit card details or paid plan activation. Use free tiers only.

## Checkpoint 1 — Firebase Project & Authentication (₹0 Spark Plan)
1. Open the Firebase Console and create a new project on the **Spark (No-Cost / ₹0)** plan. Do **not** upgrade to Blaze.
2. Go to **Build → Authentication → Sign-in method**:
   - Enable **Email/Password**.
   - Enable **Google** (select a support email).
3. Go to **Project Settings → General → Your apps**:
   - Register a **Web app** for SthalSync (we will store its public web config in Phase 8B frontend env vars later).
4. Go to **Project Settings → Service accounts**:
   - Click **Generate new private key** (Node/Python Admin SDK).
   - Save the downloaded JSON outside the repository (or keep it gitignored via `*service-account*.json`).
   - Record `FIREBASE_PROJECT_ID` and `FIREBASE_CREDENTIALS_PATH` for `backend/.env`.

## Checkpoint 2 — Supabase PostgreSQL + PostGIS (₹0 Free Plan)
1. Create a Supabase account and start a new project in the **Mumbai (`ap-south-1`)** region on the **Free** plan (`$0/month`, no card required).
2. Save the database password securely.
3. Open **SQL Editor** in Supabase and enable PostGIS:
   ```sql
   CREATE EXTENSION IF NOT EXISTS postgis;
   SELECT postgis_full_version();
   ```
4. Go to **Project Settings → Database → Connection string → URI**:
   - On Render free tier (IPv4 outbound), use **Session pooler** (`aws-0-<region>.pooler.supabase.com:5432`, username `postgres.<project_ref>`), **not** the direct IPv6-only `db.<project_ref>.supabase.co` host.
   - Use `postgresql+psycopg://` (the backend also normalizes `postgresql://` / `postgres://`) and keep `?sslmode=require`.
   - URL-encode special characters in the password (`@` → `%40`, `#` → `%23`, `/` → `%2F`, `%` → `%25`).

## Checkpoint 3 — Configure `backend/.env` & Verify Readiness
1. Copy `backend/.env.example` to `backend/.env`.
2. Fill in `DATABASE_URL`, `FIREBASE_PROJECT_ID`, and `FIREBASE_CREDENTIALS_PATH` (or client email + private key).
3. Verify the local API health endpoint reports `firebase_configured: true` and `database_configured: true`:
   ```powershell
   .\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload
   ```
   Visit `http://127.0.0.1:8000/api/v1/health`.
4. **Only after verifying Checkpoint 3**, apply the initial Alembic schema:
   ```powershell
   cd backend
   .\.venv\Scripts\alembic.exe upgrade head
   ```
5. Bootstrap the first `ADMIN` user manually via SQL/CLI script after signing up once in Firebase (never via public registration).

## Checkpoint 4 — Pre-Migration Check, Phone OTP & Existing ADMIN Recovery (`20261223_0003`)
1. **Check for Legacy Duplicate or Empty Phone Numbers in Supabase SQL Editor** (before running `alembic upgrade head`):
   ```sql
   SELECT phone_number, COUNT(*) FROM users WHERE phone_number IS NOT NULL GROUP BY phone_number HAVING COUNT(*) > 1;
   SELECT id, email, role FROM users WHERE phone_number IS NOT NULL AND btrim(phone_number) = '';
   ```
   Resolve any duplicate values or convert blank strings (`UPDATE users SET phone_number = NULL WHERE btrim(phone_number) = '';`), then run `.\.venv\Scripts\alembic.exe upgrade head`.
2. **Firebase Console Configuration for Email & Mobile OTP Verification:**
   - **Authentication → Sign-in method:** Enable **Phone** provider (alongside Email/Password and Google).
   - **Authentication → Settings → Authorized domains:** Confirm `sthal-sync.vercel.app`, `localhost`, and `127.0.0.1` are authorized for Google Sign-In and Firebase reCAPTCHA.
   - **Authentication → Settings → SMS region policy:** Allow `+91` (India) and any other required regions.
   - **Spark (₹0) vs Blaze Live SMS:** Add `+91` numbers under **Phone → Phone numbers for testing** for ₹0 QA testing; live SMS OTP delivery requires Blaze billing per Firebase quotas.
3. **Existing ADMIN Verification & Safe Recovery Procedure (No Verification Bypass):**
   - Existing `ADMIN` users keep their `id`, `firebase_uid`, and `role = 'ADMIN'` across migration `20261223_0003`, but `/admin/*` endpoints strictly require authoritative Firebase `email_verified` and `phone_number` claims.
   - Sign in as the existing `ADMIN` → `/verify-account` → verify email inbox link and complete Firebase Phone OTP (or use a configured Firebase Test Phone Number).
   - **Recovery if SMS is temporarily unavailable for the sole ADMIN:** Never manually mark `phone_verified = true` in Supabase SQL without Firebase backing (backend sync checks Firebase token claims). Instead, either configure the ADMIN's number under **Firebase Console → Authentication → Sign-in method → Phone → Phone numbers for testing** and verify via `/verify-account`, or link the verified phone number on that ADMIN's Firebase Authentication user record using Firebase Admin SDK/Console so Firebase issues an authoritative `phone_number` claim on refresh.
