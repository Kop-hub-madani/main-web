# Design System — Master

> **Source of truth for agents:** Read this file + `PRODUCT.md` + root `DESIGN.md` before any UI work.  
> **Token source in code:** `app/globals.css` (`:root` + `@theme inline`).  
> **Page overrides:** `design-system/pages/<route>.md` takes precedence over this file when present.

## Product context

| Surface | Route | Register | Component root |
|---------|-------|----------|----------------|
| Admin dashboard | `/admin/*` | product | `components/admin/` |
| Public map | `/` | product (exploratory) | `components/` (map-specific) |

## Color tokens (admin)

| Token | CSS variable | Tailwind utility | Role |
|-------|--------------|------------------|------|
| Page ground | `--admin-bg` | `bg-admin-bg` | Page background |
| Surface | `--admin-surface` | `bg-admin-surface` | Cards, tables, forms |
| Sidebar | `--admin-sidebar` | `bg-admin-sidebar` | Desktop nav shell |
| Sidebar muted | `--admin-sidebar-muted` | `text-admin-sidebar-muted` | Secondary on sidebar |
| Ink | `--admin-ink` | `text-admin-ink` | Primary text |
| Muted | `--admin-muted` | `text-admin-muted` | Secondary text, labels |
| Border | `--admin-border` | `border-admin-border` | Dividers, strokes |
| Accent | `--admin-accent` | `bg-admin-accent` | Primary actions |
| Accent hover | `--admin-accent-hover` | `hover:bg-admin-accent-hover` | Primary hover |
| Accent subtle | `--admin-accent-subtle` | `ring-admin-accent-subtle` | Focus rings |

All admin colors are **OKLCH** in `globals.css`. Canonical values are in `DESIGN.md` frontmatter.

## Map semantic colors (public `/` only)

| Name | Hex | Usage |
|------|-----|-------|
| Koperasi blue | `#2a78d6` | Marker border |
| Verified green | `#0ca30c` | Verified marker, badge |
| Supply | `#1baf7a` | Supply layer (`Sidebar.tsx`) |
| Demand | `#e34948` | Demand layer |
| Shipment | `#eb6834` | Active shipment marker |

Do **not** use map hex colors in new admin UI — use `admin-*` tokens.

## Typography

| Role | Classes | Size |
|------|---------|------|
| Page title | `text-lg font-semibold tracking-tight text-admin-ink` | 18px |
| Section title | `text-sm font-semibold text-admin-ink` | 14px |
| Body | `text-sm text-admin-ink` or `text-admin-muted` | 14px |
| Label | `text-xs text-admin-muted` or `font-medium` | 12px |
| Stat value | `text-2xl font-semibold tabular-nums` | 24px |
| Mono ref | `font-mono text-xs text-admin-muted` | 12px |

Font stack: Geist Sans (body), Geist Mono (codes). Loaded in `app/layout.tsx`.

## Spacing scale

Use Tailwind 4px grid: `1` (4px), `2` (8px), `3` (12px), `4` (16px), `5` (20px), `6` (24px), `8` (32px).

- Page sections: `space-y-6` or `space-y-8`
- Card padding: `p-4` (compact) or `p-5` (section panel)
- Touch targets: `min-h-9` (36px) minimum; `min-h-10`/`min-h-11` (44px) for primary actions

## Border radius

| Token | Value | Tailwind |
|-------|-------|----------|
| sm | 8px | `rounded-lg` |
| md | 12px | `rounded-xl` |
| full | pill | `rounded-full` |

## Component inventory (`components/admin/`)

| Component | Use when |
|-----------|----------|
| `AdminShell` | Layout wrapper for all authenticated admin pages |
| `PageHeader` | Every page — title + description + optional action |
| `StatCard` | Dashboard metrics (linked) |
| `DataTable` | Tabular inventaris / riwayat data |
| `StatusBadge` / `AiStatusBadge` | Row or card status |
| `SetoranCard` | Pending deposit review item |
| `Pagination` | Paginated lists |
| `RejectModal` | Destructive confirm with reason |
| `LoadingBlock` | Skeleton (`table` / `cards` / `text`) |
| `icons.tsx` | All structural icons |

## Page template (admin)

```tsx
<div className="space-y-6">
  <PageHeader title="…" description="…" action={…} />
  {/* alerts */}
  {/* content */}
  {/* <Pagination /> if needed */}
</div>
```

## Interaction checklist

- [ ] `cursor-pointer` on clickable elements
- [ ] `focus-visible:outline-2 outline-offset-2 outline-admin-accent`
- [ ] `transition duration-200` on hover states
- [ ] `role="alert"` on errors, `role="status"` on success banners
- [ ] `aria-current="page"` on active nav
- [ ] `prefers-reduced-motion` respected (global CSS)

## Anti-patterns (never in admin)

- Emoji icons, gradient headers, uppercase eyebrow labels on stats
- Raw `emerald-*` / `neutral-*` instead of `admin-*`
- Side-stripe borders, glassmorphism, gradient text
- One-off button/table styles in page files

## Agent workflow

1. Read `PRODUCT.md` (who/why) and `DESIGN.md` (how it looks).
2. Check `design-system/pages/<page>.md` for page-specific rules.
3. Reuse `components/admin/*` before creating new primitives.
4. Add new tokens to `globals.css` `@theme inline` — never hardcode hex in components.
5. Run `npm run build` after changes.
