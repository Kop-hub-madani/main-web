---
name: Kop-hub Main Web
description: Cooperative map and admin dashboard for koperasi desa deposit verification
colors:
  admin-accent: "oklch(0.52 0.13 155)"
  admin-accent-hover: "oklch(0.46 0.13 155)"
  admin-accent-subtle: "oklch(0.95 0.03 155)"
  admin-bg: "oklch(0.975 0.004 250)"
  admin-surface: "oklch(1 0 0)"
  admin-sidebar: "oklch(0.24 0.022 252)"
  admin-sidebar-muted: "oklch(0.72 0.02 250)"
  admin-ink: "oklch(0.22 0.022 252)"
  admin-muted: "oklch(0.48 0.018 252)"
  admin-border: "oklch(0.9 0.008 250)"
  map-supply: "#1baf7a"
  map-demand: "#e34948"
  map-koperasi: "#2a78d6"
  map-verified: "#0ca30c"
  map-shipment: "#eb6834"
  semantic-warning-bg: "#fffbeb"
  semantic-warning-text: "#b45309"
  semantic-success-bg: "#ecfdf5"
  semantic-success-text: "#047857"
  semantic-danger-bg: "#fef2f2"
  semantic-danger-text: "#b91c1c"
typography:
  body:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  title:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: "-0.01em"
  label:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.4
  data:
    fontFamily: "var(--font-geist-mono), ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: "8px"
  md: "12px"
  lg: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.admin-accent}"
    textColor: "{colors.admin-surface}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.admin-accent-hover}"
    textColor: "{colors.admin-surface}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  button-secondary:
    backgroundColor: "{colors.admin-surface}"
    textColor: "{colors.admin-ink}"
    rounded: "{rounded.sm}"
    padding: "8px 16px"
  input-default:
    backgroundColor: "{colors.admin-surface}"
    textColor: "{colors.admin-ink}"
    rounded: "{rounded.sm}"
    padding: "10px 14px"
    height: "44px"
---

# Design System: Kop-hub Main Web

## Overview

**Creative North Star: "The Counter Ledger"**

The admin experience should feel like a cooperative treasurer's counter book brought into software: cool slate structure, one confident emerald accent for primary actions, numbers you can scan in seconds. The map surface is geographic and exploratory; the admin surface is operational and restrained. Both share cooperative green and map marker colors as brand anchors, but only admin is governed by the `admin-*` token family.

**Key Characteristics:**

- Restrained color strategy: tinted cool neutrals + emerald accent on ≤10% of any screen
- Single sans family (Geist Sans) for all admin UI; Geist Mono for refs and codes only
- Tonal layering over shadows — borders and background shifts convey depth
- Fixed rem type scale (no fluid clamp headings in admin)
- Shared primitives in `components/admin/` — never one-off page styling
- Light-only; `color-scheme: light` on `:root`

## Colors

Cool slate neutrals carry structure; cooperative emerald carries action. Map semantics use fixed hex anchors from Leaflet markers.

### Primary

- **Cooperative Emerald** (`oklch(0.52 0.13 155)` / `--admin-accent`): Primary buttons, active mobile nav pill, sidebar logo tile, focus ring anchor. Hover: `--admin-accent-hover`. Subtle fill: `--admin-accent-subtle` for input focus rings.

### Neutral

- **Ledger Slate Sidebar** (`oklch(0.24 0.022 252)` / `--admin-sidebar`): Desktop sidebar background, login backdrop.
- **Sidebar Muted** (`oklch(0.72 0.02 250)` / `--admin-sidebar-muted`): Secondary text on sidebar, login subtitle.
- **Page Ground** (`oklch(0.975 0.004 250)` / `--admin-bg`): Admin page background.
- **Surface White** (`oklch(1 0 0)` / `--admin-surface`): Cards, tables, forms, modals.
- **Ink** (`oklch(0.22 0.022 252)` / `--admin-ink`): Primary text, headings.
- **Muted** (`oklch(0.48 0.018 252)` / `--admin-muted`): Secondary text, labels, placeholders context.
- **Border** (`oklch(0.9 0.008 250)` / `--admin-border`): Card borders, table dividers, input strokes.

### Map semantics (public `/` only)

- **Koperasi Blue** (`#2a78d6`): Unverified cooperative marker border.
- **Verified Green** (`#0ca30c`): Verified cooperative marker, arrival state.
- **Supply Green** (`#1baf7a`): Supply layer accent.
- **Demand Red** (`#e34948`): Demand layer accent.
- **Shipment Orange** (`#eb6834`): Active shipment marker.

### Named Rules

**The One Accent Rule.** Emerald appears on primary actions, active nav selection, and focus outlines only — never as decorative fills across whole sections.

**The Token-Only Rule.** Admin screens use Tailwind `admin-*` color utilities mapped from CSS variables in `app/globals.css`. Do not introduce raw hex or `emerald-*` / `neutral-*` in new admin components.

## Typography

**Body Font:** Geist Sans (`var(--font-geist-sans)`) with `system-ui` fallback  
**Mono Font:** Geist Mono (`var(--font-geist-mono)`) for refs, barcodes, codes

**Character:** Single-family product UI. No display/body pairing in admin. Tight, confident, readable at arm's length on a phone.

### Hierarchy

- **Page title** (600, 18px / `text-lg`, line-height 1.3): `PageHeader` title — one per page.
- **Section title** (600, 14px / `text-sm`): In-card headings like "Aksi cepat".
- **Body** (400, 14px / `text-sm`, line-height 1.5): Descriptions, table cells, card copy. Max ~65ch for prose blocks.
- **Label** (500, 12px / `text-xs`): Field labels, table headers, `dt` keys in detail grids.
- **Data** (600, 24px / `text-2xl`, `tabular-nums`): Stat card values, inventory counts.

### Named Rules

**The Fixed Scale Rule.** Admin headings use fixed rem sizes (`text-lg`, `text-sm`). No `clamp()` display type in admin.

**The Tabular Data Rule.** Numbers in tables and stat cards use `tabular-nums` to prevent layout shift.

## Elevation

Flat-by-default. Depth is conveyed through background shifts (`admin-bg` → `admin-surface`), 1px borders (`admin-border`), and hover border tint (`admin-accent/30` or `admin-accent/40`). Shadows are minimal: `shadow-sm` on hover for stat cards only; modals use `shadow-xl` with backdrop scrim.

### Named Rules

**The Flat-By-Default Rule.** No drop shadows on resting cards. Hover may add `shadow-sm`; modals are the only `shadow-xl` context.

## Components

Canonical implementations live in `components/admin/`. Extend these — do not duplicate patterns inline in pages.

### Buttons

- **Shape:** Gently rounded (8px / `rounded-lg`), min-height 44px on touch contexts (`min-h-9` or `min-h-10`).
- **Primary:** `bg-admin-accent text-white hover:bg-admin-accent-hover`, semibold `text-sm`.
- **Secondary:** `border border-admin-border bg-white text-admin-ink hover:bg-admin-bg`.
- **Destructive:** `bg-red-600 hover:bg-red-700` or outlined `border-red-200 text-red-600 hover:bg-red-50`.
- **Focus:** `focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent` (destructive: `outline-red-400`).
- **Disabled:** `disabled:opacity-50 disabled:cursor-not-allowed`.

### Status badges

- **Style:** `inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium` with colored dot + label (`StatusBadge`, `AiStatusBadge`).
- **States:** warning (amber), success (emerald), danger (red), neutral fallback. Never status by color alone.

### Cards / Containers

- **Corner:** 12px (`rounded-xl`).
- **Background:** `bg-admin-surface` on `admin-bg` page ground.
- **Border:** `border border-admin-border`.
- **Padding:** 16px (`p-4`) for list cards; 20px (`p-5`) for section panels.
- **Empty state:** Dashed border container with centered guidance copy.

### Inputs / Fields

- **Style:** `rounded-lg border border-admin-border`, min-height 44px, `text-admin-ink`.
- **Focus:** `focus:border-admin-accent focus:ring-2 focus:ring-admin-accent-subtle`.
- **Labels:** Visible `text-sm font-medium text-admin-ink` above field — never placeholder-only labels.

### Navigation (`AdminShell`)

- **Desktop:** 240px (`w-60`) slate sidebar, icon + label links, `aria-current="page"` on active.
- **Mobile:** Compact header + horizontal scroll nav pills; active pill `bg-admin-accent text-white`.
- **Icons:** Stroke SVGs from `components/admin/icons.tsx` — never emoji as structural icons.

### Tables (`DataTable`)

- Wrapped in `rounded-xl border border-admin-border`.
- Header row: `bg-admin-bg/80`, `text-xs font-medium text-admin-muted`.
- Body: row hover `hover:bg-admin-bg/50`, `tabular-nums` on numeric columns.

### Modals (`RejectModal`)

- Native `<dialog>` with `backdrop:bg-black/50`.
- Escape via close button; focus management on open.

### Page structure

Every admin page follows:

1. `PageHeader` (title + optional description + optional action slot)
2. Alert banners (`role="alert"` / `role="status"`)
3. Primary content (table, cards, or form grid)
4. `Pagination` when paginated

## Do's and Don'ts

### Do:

- **Do** read `PRODUCT.md` and this file before any admin UI work.
- **Do** use `admin-*` Tailwind tokens and shared components from `components/admin/`.
- **Do** provide loading skeletons (`LoadingBlock`) and meaningful empty states with next-step guidance.
- **Do** use inline SVG icons from `components/admin/icons.tsx`.
- **Do** keep primary actions visually distinct — one emerald CTA per section maximum.
- **Do** write Indonesian user-facing copy in sentence case.

### Don't:

- **Don't** use emoji as navigation or action icons.
- **Don't** add gradient headers (`from-emerald-600 to-teal-600`) on admin surfaces.
- **Don't** use tiny uppercase tracked eyebrows on metric labels.
- **Don't** use `border-left` greater than 1px as a colored accent stripe on cards or alerts.
- **Don't** introduce glassmorphism, gradient text, or decorative page-load animations in admin.
- **Don't** mix map sidebar `StatTile` patterns (uppercase labels, dot eyebrows) into admin — use `StatCard` instead.
- **Don't** use color alone to convey status — always pair with text and/or dot indicator in badges.
