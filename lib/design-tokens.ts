/**
 * Design token registry for Kop-hub Main Web.
 *
 * Canonical values live in app/globals.css (:root + @theme inline).
 * Documentation: DESIGN.md, design-system/MASTER.md
 *
 * Agents: import this for token *names* and documentation links —
 * do not duplicate color values here; read from CSS variables at runtime.
 */

/** Admin surface tokens — map to Tailwind utilities bg-admin-*, text-admin-*, etc. */
export const adminTokens = {
  bg: "admin-bg",
  surface: "admin-surface",
  sidebar: "admin-sidebar",
  sidebarMuted: "admin-sidebar-muted",
  ink: "admin-ink",
  muted: "admin-muted",
  border: "admin-border",
  accent: "admin-accent",
  accentHover: "admin-accent-hover",
  accentSubtle: "admin-accent-subtle",
} as const;

/** CSS custom property names (for inline styles or CSS-in-JS) */
export const adminCssVars = {
  bg: "--admin-bg",
  surface: "--admin-surface",
  sidebar: "--admin-sidebar",
  sidebarMuted: "--admin-sidebar-muted",
  ink: "--admin-ink",
  muted: "--admin-muted",
  border: "--admin-border",
  accent: "--admin-accent",
  accentHover: "--admin-accent-hover",
  accentSubtle: "--admin-accent-subtle",
} as const;

/** Map semantic colors — public map only; defined in globals.css markers + Sidebar */
export const mapSemanticColors = {
  koperasi: "#2a78d6",
  verified: "#0ca30c",
  supply: "#1baf7a",
  demand: "#e34948",
  shipment: "#eb6834",
} as const;

/** Shared admin component paths — prefer importing these over duplicating UI */
export const adminComponents = {
  shell: "@/components/admin/AdminShell",
  pageHeader: "@/components/admin/PageHeader",
  statCard: "@/components/admin/StatCard",
  dataTable: "@/components/admin/DataTable",
  statusBadge: "@/components/admin/StatusBadge",
  aiStatusBadge: "@/components/admin/StatusBadge",
  setoranCard: "@/components/admin/SetoranCard",
  pagination: "@/components/admin/Pagination",
  rejectModal: "@/components/admin/RejectModal",
  loadingBlock: "@/components/admin/LoadingBlock",
  icons: "@/components/admin/icons",
} as const;

export type AdminToken = keyof typeof adminTokens;
