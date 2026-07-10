# Product

## Register

product

Dual-surface web app: a public cooperative map (`/`) and an authenticated admin dashboard (`/admin/*`). Design documentation treats **admin** as the primary product register; the map is a secondary exploratory surface that shares brand colors but uses older layout patterns pending alignment.

## Users

- **Cooperative operators** (pengurus/karyawan): verify member crop deposits, manage inventory visibility, review barang masuk history, view cooperative profile. Often at a counter or desk, sometimes on mobile between serving members.
- **Public visitors** (map): explore village cooperatives, demand/supply signals, and shipment overlays on an interactive map.

## Product Purpose

Help Indonesian village cooperatives (koperasi desa) operationalize member deposits: operators review AI-assisted setoran verification, approve or reject with reason, and see inventory update. The map prototype visualizes cooperative supply/demand geography for the broader Kop-hub ecosystem.

Success looks like: operators trust the admin UI enough to process setoran quickly without re-reading labels; data states (pending, approved, rejected) are obvious at a glance.

## Brand Personality

Practical, trustworthy, grounded. Not corporate SaaS, not flashy civic-tech marketing. Feels like a well-maintained ledger and counter tool — calm, legible, respectful of the operator's time. Indonesian copy throughout admin surfaces.

Three words: **jelas**, **andalan**, **ringkas** (clear, reliable, concise).

## Anti-references

- Generic AI admin dashboards: emerald gradient headers, emoji navigation icons, uppercase tracked eyebrows on every metric card.
- SaaS hero-metric templates (big number + tiny label + gradient accent).
- Glassmorphism, decorative motion, numbered section scaffolding (01 / 02 / 03) without real sequence meaning.
- Dark mode with neon accents (app is light-only by design).
- Ornate marketing landing patterns on operational screens.

## Design Principles

1. **Design serves the task** — density and clarity over decoration; operators are in flow.
2. **One visual vocabulary per surface** — admin uses `admin-*` tokens and shared components under `components/admin/`; do not mix map sidebar patterns into admin.
3. **State is visible** — pending, success, error, loading, and empty states are first-class; never color-only.
4. **Consistency beats surprise** — same button, badge, table, and page-header patterns on every admin screen.
5. **Accessible by default** — WCAG AA contrast, 44px touch targets, keyboard focus rings, `prefers-reduced-motion` respected.

## Accessibility & Inclusion

- Target **WCAG 2.1 AA** for admin UI (4.5:1 body text, 3:1 large text and UI glyphs).
- Light mode only; `color-scheme: light` prevents browser dark-mode form styling bugs.
- Respect `prefers-reduced-motion: reduce` (global override in `globals.css`).
- Indonesian language for user-facing admin copy; `lang` on root layout should be `id` when admin work is in scope.
