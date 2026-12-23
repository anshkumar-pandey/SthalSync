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
