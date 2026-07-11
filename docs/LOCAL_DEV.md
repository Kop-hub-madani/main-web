# Local development — main-web + main-api

Guide for running the cooperative map and admin dashboard against a local API and database.

## Architecture

| Service | URL | Purpose |
|---------|-----|---------|
| **main-web** | http://localhost:3000 | Public map (`/`) + admin dashboard (`/admin/*`) |
| **main-api** | http://localhost:8000 | FastAPI backend (auth, setoran, koperasi data) |
| **Local Postgres** | `localhost:5433` | Dev database (Docker) — see [main-api docs](https://github.com/Kop-hub-madani/main-api/blob/cursor/kop-hub-fastapi-ai-api/docs/LOCAL_DEV.md) |

The web app calls the API at `NEXT_PUBLIC_API_BASE_URL` or defaults to `http://localhost:8000`.

## Prerequisites

- Node.js 20+
- Python 3.12+ (for main-api)
- Docker (for local Postgres — recommended)

Clone both repos as siblings:

```text
~/projects/
  main-web/
  main-api/
```

## 1. Start the API and database

From **main-api** (full steps in that repo's `docs/LOCAL_DEV.md`):

```bash
cd main-api
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

docker compose -f docker-compose.dev.yml up -d

DB_HOST=localhost DB_PORT=5433 DB_DATABASE=kop_hub_dev \
DB_USERNAME=kop_hub DB_PASSWORD=kop_hub_dev TABLE_PREFIX=kop_hub_madani \
.venv/bin/python scripts/seed_local_dev.py

DB_HOST=localhost DB_PORT=5433 DB_DATABASE=kop_hub_dev \
DB_USERNAME=kop_hub DB_PASSWORD=kop_hub_dev TABLE_PREFIX=kop_hub_madani \
.venv/bin/uvicorn app.main:app --reload --port 8000
```

Verify: http://localhost:8000/health → `{"status":"ok","table_prefix":"kop_hub_madani"}`

## 2. Start the web app

```bash
cd main-web
npm install
npm run dev
```

Open:

- Map: http://localhost:3000
- Admin login: http://localhost:3000/admin/login

## 3. Test operator login

After seeding the local database:

| Field | Value |
|-------|--------|
| Kode koperasi | `KOP-TEST00000001` |
| NIK | `3201010101010001` |
| Password | `rahasia123` |

The operator must exist in `pengurus_koperasi` and `kop_hub_madani_pengguna_app` — the seed script creates both.

### Admin routes

| Path | Description |
|------|-------------|
| `/admin` | Dashboard ringkasan |
| `/admin/setoran` | Verify pending deposits |
| `/admin/inventaris` | Inventory table |
| `/admin/barang-masuk` | Incoming goods history |
| `/admin/profil` | Cooperative profile |

## Environment variables

Optional `.env.local` in **main-web**:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

If unset, the client defaults to `http://localhost:8000`.

## Authentication (web)

- Login calls `POST /api/v1/auth/login` on main-api.
- Session is stored in **sessionStorage** and a **cookie** (`koperasi-admin-session`).
- **Middleware** (`middleware.ts`) redirects unauthenticated users from `/admin/*` to `/admin/login` before the page loads.
- Only users listed as **pengurus** or **karyawan** for the koperasi can use the admin UI (checked after login).

## Hackathon shared database

The hackathon PostgreSQL (`34.101.155.200`) may not grant `CREATE TABLE` to participants. If login returns **"Database tidak tersedia"**, team tables (`kop_hub_madani_*`) are missing — use the **local Docker setup** above, or ask organizers to run `scripts/init_team_tables.sql` with elevated privileges.

## Design system

Agents and contributors should read before UI work:

- `PRODUCT.md` — product context
- `DESIGN.md` — visual tokens and components
- `design-system/MASTER.md` — token tables and checklist
- `AGENTS.md` — quick rules for AI assistants

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| Redirect loop on `/admin` | Clear cookies for localhost; log in again |
| "Database tidak tersedia" on login | API not on local DB, or team tables missing — re-run seed |
| "bukan pengurus atau karyawan" | NIK not in `pengurus_koperasi` / `karyawan_koperasi` for that koperasi |
| CORS errors | Ensure `ALLOWED_ORIGINS` in main-api `.env` includes `http://localhost:3000` |
| Empty setoran queue | Re-run `seed_local_dev.py` or submit test data via mobile API |
