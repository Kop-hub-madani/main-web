"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { AppData, VerifyStatus } from "@/lib/types";
import { loadData, saveData } from "@/lib/store";
import { currentAdmin, logoutAdmin, type AdminUser } from "@/lib/auth";
import { resolveShipments, formatRemaining } from "@/lib/shipments";

const KIND_BADGE = {
  demand: { label: "🔴 Demand", cls: "bg-red-50 text-red-700" },
  supply: { label: "🟢 Supply", cls: "bg-emerald-50 text-emerald-700" },
} as const;

const STATUS_BADGE: Record<VerifyStatus, { label: string; cls: string }> = {
  pending: { label: "⏳ Menunggu", cls: "bg-amber-100 text-amber-700" },
  approved: { label: "✓ Disetujui", cls: "bg-emerald-100 text-emerald-700" },
  rejected: { label: "✕ Ditolak", cls: "bg-red-100 text-red-600" },
};

function formatDate(ts: number): string {
  return new Date(ts).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [checked, setChecked] = useState(false);
  const [data, setData] = useState<AppData | null>(null);
  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const user = currentAdmin();
    if (!user) {
      router.replace("/admin/login");
      return;
    }
    setAdmin(user);
    setChecked(true);
    setData(loadData());
    const onStorage = (e: StorageEvent) => {
      if (e.key?.startsWith("koperasi-map")) setData(loadData());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [router]);

  const hasMoving =
    data?.shipments.some((s) => now < s.departAt + s.durationMs) ?? false;
  useEffect(() => {
    if (!hasMoving) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasMoving]);

  const shipmentViews = useMemo(
    () => (data ? resolveShipments(data.shipments, data.koperasi, now) : []),
    [data, now]
  );

  function update(next: AppData) {
    setData(next);
    saveData(next);
  }

  function setStatus(id: string, status: VerifyStatus) {
    if (!data) return;
    update({
      ...data,
      feedback: data.feedback.map((f) => (f.id === id ? { ...f, status } : f)),
    });
  }

  function confirmShipment(id: string) {
    if (!data) return;
    update({
      ...data,
      shipments: data.shipments.map((s) =>
        s.id === id ? { ...s, receivedConfirmed: true } : s
      ),
    });
  }

  function toggleKoperasiVerified(id: string) {
    if (!data) return;
    update({
      ...data,
      koperasi: data.koperasi.map((k) =>
        k.id === id ? { ...k, verified: !k.verified } : k
      ),
    });
  }

  if (!checked || !admin || !data) {
    return (
      <div className="flex h-dvh items-center justify-center text-sm text-neutral-500">
        Memuat…
      </div>
    );
  }

  const pending = data.feedback.filter((f) => f.status === "pending");
  const reports = tab === "pending" ? pending : data.feedback;
  const arrivedUnconfirmed = shipmentViews.filter(
    (v) => v.arrived && !v.shipment.receivedConfirmed
  );

  return (
    <div className="min-h-dvh flex-1 bg-neutral-100">
      {/* Header */}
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
                {admin.name}
                {admin.koperasiName ? ` · ${admin.koperasiName}` : ""}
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
              onClick={() => {
                logoutAdmin();
                router.replace("/admin/login");
              }}
              className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold transition hover:bg-white/25"
            >
              Keluar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        {/* Ringkasan */}
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Menunggu verifikasi", pending.length, "#f59e0b"],
            [
              "Laporan disetujui",
              data.feedback.filter((f) => f.status === "approved").length,
              "#1baf7a",
            ],
            ["Kiriman perlu konfirmasi", arrivedUnconfirmed.length, "#eb6834"],
            [
              "Koperasi terverifikasi",
              `${data.koperasi.filter((k) => k.verified).length}/${data.koperasi.length}`,
              "#2a78d6",
            ],
          ].map(([label, value, accent]) => (
            <div
              key={label as string}
              className="rounded-2xl border border-neutral-200/80 bg-white px-4 py-3 shadow-sm"
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: accent as string }}
                />
                <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                  {label}
                </span>
              </div>
              <div className="mt-1 text-2xl font-bold text-neutral-900">
                {value}
              </div>
            </div>
          ))}
        </section>

        {/* Verifikasi laporan anggota */}
        <section className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-neutral-800">
              📥 Kiriman laporan anggota koperasi
            </h2>
            <div className="inline-flex rounded-full bg-neutral-100 p-0.5">
              {(
                [
                  ["pending", `Menunggu (${pending.length})`],
                  ["all", `Semua (${data.feedback.length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                    tab === key
                      ? "bg-neutral-900 text-white shadow"
                      : "text-neutral-500 hover:text-neutral-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {reports.length === 0 && (
              <p className="py-4 text-center text-sm text-neutral-400">
                {tab === "pending"
                  ? "🎉 Tidak ada laporan yang menunggu verifikasi."
                  : "Belum ada laporan."}
              </p>
            )}
            {reports
              .slice()
              .sort((a, b) => b.createdAt - a.createdAt)
              .map((f) => (
                <div
                  key={f.id}
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200/80 px-3.5 py-2.5"
                >
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${KIND_BADGE[f.kind].cls}`}
                  >
                    {KIND_BADGE[f.kind].label}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-neutral-800">
                      {f.item}{" "}
                      <span className="font-normal text-neutral-500">
                        — {f.qty} {f.unit}
                      </span>
                    </div>
                    <div className="truncate text-xs text-neutral-500">
                      {f.category}
                      {f.contributor ? ` · ${f.contributor}` : ""} ·{" "}
                      {formatDate(f.createdAt)}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${STATUS_BADGE[f.status].cls}`}
                  >
                    {STATUS_BADGE[f.status].label}
                  </span>
                  {f.status === "pending" ? (
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        onClick={() => setStatus(f.id, "approved")}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                      >
                        ✓ Setujui
                      </button>
                      <button
                        onClick={() => setStatus(f.id, "rejected")}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50"
                      >
                        ✕ Tolak
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setStatus(f.id, "pending")}
                      className="shrink-0 text-xs text-neutral-400 underline-offset-2 hover:text-neutral-700 hover:underline"
                    >
                      Ubah
                    </button>
                  )}
                </div>
              ))}
          </div>
        </section>

        {/* Konfirmasi pengiriman */}
        <section className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-800">
            🚚 Pengiriman antar koperasi
          </h2>
          <div className="mt-3 space-y-2">
            {shipmentViews.length === 0 && (
              <p className="py-4 text-center text-sm text-neutral-400">
                Belum ada pengiriman.
              </p>
            )}
            {shipmentViews.map((v) => (
              <div
                key={v.shipment.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200/80 px-3.5 py-2.5"
              >
                <span className="text-lg">{v.arrived ? "📦" : "🚚"}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-neutral-800">
                    {v.shipment.item}
                  </div>
                  <div className="truncate text-xs text-neutral-500">
                    {v.from.name} → {v.to.name} · {v.distanceKm.toFixed(2)} km
                  </div>
                </div>
                {v.arrived ? (
                  v.shipment.receivedConfirmed ? (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      ✓ Diterima
                    </span>
                  ) : (
                    <button
                      onClick={() => confirmShipment(v.shipment.id)}
                      className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                    >
                      ✓ Konfirmasi diterima
                    </button>
                  )
                ) : (
                  <span className="shrink-0 rounded-full bg-orange-100 px-2.5 py-0.5 text-[11px] font-bold text-orange-700 tabular-nums">
                    {Math.round(v.t * 100)}% · {formatRemaining(v.remainingMs)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Verifikasi koperasi */}
        <section className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-bold text-neutral-800">
            🏪 Verifikasi koperasi
          </h2>
          <div className="mt-3 space-y-2">
            {data.koperasi.map((k) => (
              <div
                key={k.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200/80 px-3.5 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold text-neutral-800">
                    {k.name}
                  </div>
                  <div className="truncate text-xs text-neutral-500">
                    {k.category}
                    {k.products.length > 0
                      ? ` · ${k.products.join(", ")}`
                      : ""}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    k.verified
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {k.verified ? "✓ Terverifikasi" : "⏳ Belum"}
                </span>
                <button
                  onClick={() => toggleKoperasiVerified(k.id)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    k.verified
                      ? "border border-neutral-300 text-neutral-600 hover:bg-neutral-50"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                  }`}
                >
                  {k.verified ? "Cabut verifikasi" : "✓ Verifikasi"}
                </button>
              </div>
            ))}
          </div>
        </section>

        <p className="pb-4 text-center text-[11px] text-neutral-400">
          Prototipe — akun & data tersimpan di browser (localStorage), belum
          memakai backend.
        </p>
      </main>
    </div>
  );
}
