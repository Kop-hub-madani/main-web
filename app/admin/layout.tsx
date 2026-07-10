"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getSession } from "@/lib/api/auth";
import { getProfil } from "@/lib/api/koperasi";
import type { AdminSession } from "@/lib/api/types";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isLogin = pathname === "/admin/login";
  const [session, setSession] = useState<AdminSession | null>(null);
  const [koperasiName, setKoperasiName] = useState<string | null>(null);
  const [checked, setChecked] = useState(isLogin);

  useEffect(() => {
    if (isLogin) {
      setChecked(true);
      return;
    }

    const s = getSession();
    if (!s) {
      router.replace("/admin/login");
      return;
    }
    setSession(s);
    setChecked(true);

    getProfil(s.koperasi_ref)
      .then((p) => setKoperasiName(p.nama_koperasi))
      .catch(() => setKoperasiName(null));
  }, [isLogin, router]);

  if (!checked) {
    return (
      <div className="flex h-dvh items-center justify-center bg-admin-bg">
        <div className="flex items-center gap-2 text-sm text-admin-muted">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-admin-border border-t-admin-accent" />
          Memuat…
        </div>
      </div>
    );
  }

  if (isLogin) {
    return <>{children}</>;
  }

  if (!session) {
    return (
      <div className="flex h-dvh items-center justify-center bg-admin-bg">
        <div className="flex items-center gap-2 text-sm text-admin-muted">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-admin-border border-t-admin-accent" />
          Memuat…
        </div>
      </div>
    );
  }

  return (
    <AdminShell session={session} koperasiName={koperasiName}>
      {children}
    </AdminShell>
  );
}
