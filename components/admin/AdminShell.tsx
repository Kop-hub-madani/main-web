"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearSession } from "@/lib/api/auth";
import type { AdminSession } from "@/lib/api/types";
import {
  IconHistory,
  IconInbox,
  IconLayoutDashboard,
  IconLogOut,
  IconMap,
  IconPackage,
  IconUser,
} from "./icons";

const NAV = [
  { href: "/admin", label: "Ringkasan", icon: IconLayoutDashboard, exact: true },
  { href: "/admin/setoran", label: "Setoran", icon: IconInbox },
  { href: "/admin/inventaris", label: "Inventaris", icon: IconPackage },
  { href: "/admin/barang-masuk", label: "Riwayat", icon: IconHistory },
  { href: "/admin/profil", label: "Profil", icon: IconUser },
] as const;

interface AdminShellProps {
  session: AdminSession;
  koperasiName?: string | null;
  children: React.ReactNode;
}

export function AdminShell({
  session,
  koperasiName,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const displayName = koperasiName ?? session.koperasi_ref;

  return (
    <div className="min-h-dvh flex-1 bg-admin-bg lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col bg-admin-sidebar text-white lg:flex">
        <div className="border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white border border-neutral-200/50 p-1 text-white overflow-hidden">
              <img src="/logo.png" className="h-full w-full object-contain" alt="Koperasi Logo" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold leading-tight">
                {displayName}
              </p>
              <p className="truncate text-xs text-admin-sidebar-muted">
                {session.nama ?? "Operator"}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Navigasi admin">
          {NAV.map(({ href, label, icon: Icon, ...rest }) => {
            const active = isActive(href, "exact" in rest ? rest.exact : false);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 ${
                  active
                    ? "bg-white/12 text-white"
                    : "text-admin-sidebar-muted hover:bg-white/8 hover:text-white"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="h-[18px] w-[18px] shrink-0 opacity-90" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-white/10 px-3 py-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-admin-sidebar-muted transition duration-200 hover:bg-white/8 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
          >
            <IconMap className="h-[18px] w-[18px] shrink-0" />
            Lihat peta
          </Link>
          <button
            type="button"
            onClick={() => {
              clearSession();
              router.replace("/admin/login");
            }}
            className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-admin-sidebar-muted transition duration-200 hover:bg-white/8 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
          >
            <IconLogOut className="h-[18px] w-[18px] shrink-0" />
            Keluar
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="border-b border-admin-border bg-admin-surface lg:hidden">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white border border-neutral-200/50 p-1 text-white overflow-hidden">
                <img src="/logo.png" className="h-full w-full object-contain" alt="Koperasi Logo" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-admin-ink">
                  {displayName}
                </p>
                <p className="truncate text-xs text-admin-muted">
                  {session.nama ?? "Operator"}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <Link
                href="/"
                aria-label="Lihat peta"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-admin-muted transition hover:bg-admin-bg hover:text-admin-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
              >
                <IconMap className="h-[18px] w-[18px]" />
              </Link>
              <button
                type="button"
                aria-label="Keluar"
                onClick={() => {
                  clearSession();
                  router.replace("/admin/login");
                }}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-admin-muted transition hover:bg-admin-bg hover:text-admin-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
              >
                <IconLogOut className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
          <nav
            className="flex gap-1 overflow-x-auto px-4 pb-3"
            aria-label="Navigasi admin"
          >
            {NAV.map(({ href, label, ...rest }) => {
              const active = isActive(
                href,
                "exact" in rest ? rest.exact : false
              );
              return (
                <Link
                  key={href}
                  href={href}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent ${
                    active
                      ? "bg-admin-accent text-white"
                      : "bg-admin-bg text-admin-muted hover:text-admin-ink"
                  }`}
                  aria-current={active ? "page" : undefined}
                >
                  {label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
