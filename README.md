# Kop-hub Main Web

Next.js frontend for **Kop-hub Madani**: a public cooperative supply/demand map and an **admin dashboard** for operators to verify member deposits (setoran), view inventory, and manage cooperative data via [main-api](https://github.com/Kop-hub-madani/main-api).

## Features

- **Public map** (`/`) — interactive Leaflet map of koperasi, demand/supply layers, shipments
- **Admin dashboard** (`/admin/*`) — operator login, pending setoran verification, inventaris, riwayat barang masuk, profil koperasi
- **Design system** — documented tokens and shared components under `components/admin/`

## Quick start (local)

You need **main-api** running (see [main-api local dev](https://github.com/Kop-hub-madani/main-api/blob/cursor/kop-hub-fastapi-ai-api/docs/LOCAL_DEV.md)).

```bash
# Terminal 1 — API (from main-api repo, after Docker + seed)
cd main-api
docker compose -f docker-compose.dev.yml up -d
# ... seed + uvicorn (see main-api docs)

# Terminal 2 — Web
cd main-web
npm install
npm run dev
```

| URL | Description |
|-----|-------------|
| http://localhost:3000 | Public map |
| http://localhost:3000/admin/login | Operator login |
| http://localhost:8000/docs | API Swagger (main-api) |

**Local test login** (after `seed_local_dev.py`):

| Field | Value |
|-------|--------|
| Kode koperasi | `KOP-TEST00000001` |
| NIK | `3201010101010001` |
| Password | `rahasia123` |

Full setup: **[docs/LOCAL_DEV.md](./docs/LOCAL_DEV.md)**

## Environment

| Variable | Default | Description |
|----------|---------|-------------|
| `NEXT_PUBLIC_API_BASE_URL` | `http://localhost:8000` | main-api base URL |

Create `.env.local` to override:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

## Project structure

```text
app/
  page.tsx              # Public map
  admin/                # Operator dashboard (auth required)
    login/
    setoran/
    inventaris/
    ...
components/
  admin/                # Shared admin UI (shell, tables, badges, …)
lib/
  api/                  # API client, auth, session, types
middleware.ts           # Server-side admin auth redirect
design-system/          # Design tokens docs for contributors
PRODUCT.md              # Product context
DESIGN.md               # Visual design system
```

## Scripts

```bash
npm run dev      # Development server
npm run build    # Production build
npm run start    # Start production server
npm run lint     # ESLint
```

## Authentication

- Operators log in with **kode koperasi**, **NIK**, and **password** (main-api JWT).
- Session: `sessionStorage` + cookie for middleware.
- `/admin/*` (except login) redirects to `/admin/login` when unauthenticated.
- Map (`/`) remains public.

## Documentation

| Doc | Purpose |
|-----|---------|
| [docs/LOCAL_DEV.md](./docs/LOCAL_DEV.md) | Full local setup with main-api |
| [PRODUCT.md](./PRODUCT.md) | Users, goals, anti-patterns |
| [DESIGN.md](./DESIGN.md) | Colors, typography, components |
| [design-system/MASTER.md](./design-system/MASTER.md) | Token reference for UI work |
| [AGENTS.md](./AGENTS.md) | Rules for AI coding assistants |

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router)
- [React 19](https://react.dev)
- [Tailwind CSS 4](https://tailwindcss.com)
- [Leaflet](https://leafletjs.com) / react-leaflet (map)
- [Geist](https://vercel.com/font) (typography)

## Related repos

- **[main-api](https://github.com/Kop-hub-madani/main-api)** — FastAPI backend, NLP/ComVis setoran, PostgreSQL

## License

Private — Kop-hub Madani hackathon project.
