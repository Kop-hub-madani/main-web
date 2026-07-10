<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Design system (read before UI work)

1. **`PRODUCT.md`** — users, purpose, register, anti-references
2. **`DESIGN.md`** — visual tokens (YAML frontmatter), typography, components, do's/don'ts
3. **`design-system/MASTER.md`** — token tables, component inventory, agent checklist
4. **`design-system/pages/<route>.md`** — page-specific overrides (e.g. `admin.md`, `map.md`)
5. **`lib/design-tokens.ts`** — token name registry; canonical values in `app/globals.css`

### Admin UI rules

- Use `admin-*` Tailwind tokens only (not raw `emerald-*` / `neutral-*`)
- Reuse `components/admin/*` before creating new primitives
- SVG icons from `components/admin/icons.tsx` — no emoji as structural icons
- Every admin page: `PageHeader` → content → optional `Pagination`
