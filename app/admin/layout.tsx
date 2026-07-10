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
      <div className="flex h-dvh items-center justify-center text-sm text-neutral-500">
        Memuat…
      </div>
    );
  }

  if (isLogin) {
    return <>{children}</>;
  }

  if (!session) {
    return (
      <div className="flex h-dvh items-center justify-center text-sm text-neutral-500">
        Memuat…
      </div>
    );
  }

  return (
    <AdminShell session={session} koperasiName={koperasiName}>
      {children}
    </AdminShell>
  );
}
