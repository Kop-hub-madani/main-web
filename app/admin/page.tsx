"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { listBarangMasuk, listInventaris } from "@/lib/api/koperasi";
import { listPending } from "@/lib/api/setoran";

export default function AdminDashboardPage() {
  const session = getSession();
  const koperasiRef = session?.koperasi_ref ?? "";

  const [stats, setStats] = useState({
    pending: 0,
    inventaris: 0,
    approved: 0,
    rejected: 0,
    pendingReview: 0,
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
        let pendingReview = 0;
        for (const row of barangRes.items) {
          if (row.status === "Approved") approved++;
          else if (row.status === "Rejected") rejected++;
          else if (row.status === "Pending Review") pendingReview++;
        }

        setStats({
          pending: pendingRes.total,
          inventaris: inventarisRes.total,
          approved,
          rejected,
          pendingReview,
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

  const cards = [
    {
      label: "Setoran menunggu",
      value: loading ? "…" : stats.pending,
      accent: "#f59e0b",
      href: "/admin/setoran",
    },
    {
      label: "Item inventaris",
      value: loading ? "…" : stats.inventaris,
      accent: "#1baf7a",
      href: "/admin/inventaris",
    },
    {
      label: "Disetujui (sample)",
      value: loading ? "…" : stats.approved,
      accent: "#2a78d6",
      href: "/admin/barang-masuk",
    },
    {
      label: "Ditolak (sample)",
      value: loading ? "…" : stats.rejected,
      accent: "#eb6834",
      href: "/admin/barang-masuk",
    },
  ];

  return (
    <div className="space-y-6">
      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map(({ label, value, accent, href }) => (
          <Link
            key={label}
            href={href}
            className="rounded-2xl border border-neutral-200/80 bg-white px-4 py-3 shadow-sm transition hover:border-emerald-200 hover:shadow-md"
          >
            <div className="flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ background: accent }}
              />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                {label}
              </span>
            </div>
            <div className="mt-1 text-2xl font-bold text-neutral-900">
              {value}
            </div>
          </Link>
        ))}
      </section>

      <section className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm">
        <h2 className="text-sm font-bold text-neutral-800">Aksi cepat</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href="/admin/setoran"
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
          >
            Verifikasi setoran ({loading ? "…" : stats.pending})
          </Link>
          <Link
            href="/admin/inventaris"
            className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Lihat inventaris
          </Link>
          <Link
            href="/admin/barang-masuk"
            className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Riwayat barang masuk
          </Link>
          <Link
            href="/admin/profil"
            className="rounded-lg border border-neutral-200 px-4 py-2 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
          >
            Profil koperasi
          </Link>
        </div>
      </section>

      <p className="pb-4 text-center text-[11px] text-neutral-400">
        Terhubung ke main-api — data setoran, inventaris, dan profil dari
        database.
      </p>
    </div>
  );
}
