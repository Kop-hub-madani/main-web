# Admin pages (`/admin/*`)

> Overrides `design-system/MASTER.md` for authenticated admin surfaces.

## Layout

- Wrapped by `AdminShell` via `app/admin/layout.tsx` (auth gate + shell).
- Login (`/admin/login`) renders **without** shell — full-viewport slate backdrop.
- Content max-width: `max-w-5xl`, horizontal padding `px-4 sm:px-6 lg:px-8`.

## Navigation

| Route | Label | Icon |
|-------|-------|------|
| `/admin` | Ringkasan | `IconLayoutDashboard` |
| `/admin/setoran` | Setoran | `IconInbox` |
| `/admin/inventaris` | Inventaris | `IconPackage` |
| `/admin/barang-masuk` | Riwayat | `IconHistory` |
| `/admin/profil` | Profil | `IconUser` |

## Per-page patterns

### Ringkasan (`/admin`)

- `PageHeader` + 4× `StatCard` grid (`grid-cols-2 sm:grid-cols-4`)
- Stat tones: `warning`, `success`, `info`, `danger`
- "Aksi cepat" section: one primary + secondary links

### Setoran (`/admin/setoran`)

- `PageHeader` with pending count badge in `action` slot
- List of `SetoranCard` components
- Empty state: dashed border, guidance to wait for new deposits
- `LoadingBlock variant="cards"`

### Inventaris & Riwayat

- `PageHeader` + `DataTable` + `Pagination`
- Numeric columns: `text-right tabular-nums font-medium`
- `LoadingBlock variant="table"`

### Profil (`/admin/profil`)

- `PageHeader` with koperasi name in description
- Field grid: `rounded-lg border border-admin-border bg-admin-bg/50 px-4 py-3`
- "Tentang koperasi" as prose block in bordered section

## Copy locale

All user-facing strings: **Bahasa Indonesia**, sentence case, active voice on buttons ("Setujui", "Tolak", "Masuk").

## API feedback

- Errors: `rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700` + `role="alert"`
- Success: `bg-emerald-50 text-emerald-800` + `role="status"`
