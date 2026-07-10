"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { listBarangMasuk, listInventaris } from "@/lib/api/koperasi";
import { listPending } from "@/lib/api/setoran";
import { PageHeader } from "@/components/admin/PageHeader";
import { StatCard } from "@/components/admin/StatCard";

export default function AdminDashboardPage() {
  const session = getSession();
  const koperasiRef = session?.koperasi_ref ?? "";

  const [stats, setStats] = useState({
    pending: 0,
    inventaris: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!koperasiRef) return;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [pendingRes, inventarisRes, barangRes] = await Promise.all([
          listPending(koperasiRef, 1, 0),
          listInventaris(koperasiRef, "team", 1, 0),
          listBarangMasuk(koperasiRef, "team", 100, 0),
        ]);

        let approved = 0;
        let rejected = 0;
        for (const row of barangRes.items) {
          if (row.status === "Approved") approved++;
          else if (row.status === "Rejected") rejected++;
        }

        setStats({
          pending: pendingRes.total,
          inventaris: inventarisRes.total,
          approved,
          rejected,
        });
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.detail
            : "Gagal memuat ringkasan dashboard."
        );
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [koperasiRef]);

  const placeholder = "…";

  return (
    <div className="space-y-8">
      <PageHeader
        title="Ringkasan"
        description="Pantau antrian verifikasi, stok inventaris, dan status setoran terbaru."
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <section
        className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4"
        aria-label="Statistik ringkasan"
      >
        <StatCard
          label="Setoran menunggu"
          value={loading ? placeholder : stats.pending}
          href="/admin/setoran"
          tone="warning"
        />
        <StatCard
          label="Item inventaris"
          value={loading ? placeholder : stats.inventaris}
          href="/admin/inventaris"
          tone="success"
        />
        <StatCard
          label="Disetujui (sample)"
          value={loading ? placeholder : stats.approved}
          href="/admin/barang-masuk"
          tone="info"
        />
        <StatCard
          label="Ditolak (sample)"
          value={loading ? placeholder : stats.rejected}
          href="/admin/barang-masuk"
          tone="danger"
        />
      </section>

      <section className="rounded-xl border border-admin-border bg-admin-surface p-5">
        <h2 className="text-sm font-semibold text-admin-ink">Aksi cepat</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link
            href="/admin/setoran"
            className="inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-admin-accent px-4 py-2 text-sm font-semibold text-white transition duration-200 hover:bg-admin-accent-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
          >
            Verifikasi setoran ({loading ? placeholder : stats.pending})
          </Link>
          <Link
            href="/admin/inventaris"
            className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-admin-border bg-white px-4 py-2 text-sm font-medium text-admin-ink transition duration-200 hover:bg-admin-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
          >
            Lihat inventaris
          </Link>
          <Link
            href="/admin/barang-masuk"
            className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-admin-border bg-white px-4 py-2 text-sm font-medium text-admin-ink transition duration-200 hover:bg-admin-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
          >
            Riwayat barang masuk
          </Link>
          <Link
            href="/admin/profil"
            className="inline-flex min-h-10 cursor-pointer items-center rounded-lg border border-admin-border bg-white px-4 py-2 text-sm font-medium text-admin-ink transition duration-200 hover:bg-admin-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
          >
            Profil koperasi
          </Link>
        </div>
      </section>

      <p className="text-center text-xs text-admin-muted">
        Terhubung ke main-api — data setoran, inventaris, dan profil dari
        database.
      </p>
    </div>
  );
}
