"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearSession } from "@/lib/api/auth";
import type { AdminSession } from "@/lib/api/types";

const NAV = [
  { href: "/admin", label: "Ringkasan", exact: true },
  { href: "/admin/setoran", label: "Setoran" },
  { href: "/admin/inventaris", label: "Inventaris" },
  { href: "/admin/barang-masuk", label: "Riwayat" },
  { href: "/admin/profil", label: "Profil" },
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

  return (
    <div className="min-h-dvh flex-1 bg-neutral-100">
      <header className="bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-xl">
              🏪
            </span>
            <div>
              <h1 className="text-base font-bold leading-tight">
                Dashboard Admin Koperasi
              </h1>
              <p className="text-xs text-emerald-100">
                {session.nama ?? "Operator"}
                {koperasiName ? ` · ${koperasiName}` : ` · ${session.koperasi_ref}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold transition hover:bg-white/25"
            >
              🗺️ Lihat peta
            </Link>
            <button
              type="button"
              onClick={() => {
                clearSession();
                router.replace("/admin/login");
              }}
              className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold transition hover:bg-white/25"
            >
              Keluar
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-3">
          {NAV.map(({ href, label, ...rest }) => (
            <Link
              key={href}
              href={href}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                isActive(href, "exact" in rest ? rest.exact : false)
                  ? "bg-white text-emerald-700 shadow"
                  : "text-emerald-100 hover:bg-white/15"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
    </div>
  );
}
