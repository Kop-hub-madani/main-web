"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { approve, reject } from "@/lib/api/setoran";
import type { PendingSetoranItem } from "@/lib/api/types";
import { formatDate } from "@/lib/api/utils";
import { AiStatusBadge } from "./StatusBadge";
import { RejectModal } from "./RejectModal";

interface SetoranCardProps {
  item: PendingSetoranItem;
  koperasiRef: string;
  onUpdated: (message: string) => void;
  onError: (message: string) => void;
}

export function SetoranCard({
  item,
  koperasiRef,
  onUpdated,
  onError,
}: SetoranCardProps) {
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);

  async function handleApprove() {
    setBusy("approve");
    try {
      const res = await approve(koperasiRef, item.barang_masuk_ref);
      onUpdated(
        `Setoran disetujui. Stok inventaris: ${res.inventaris_stok.toLocaleString("id-ID")}`
      );
    } catch (err) {
      onError(err instanceof ApiError ? err.detail : "Gagal menyetujui setoran.");
    } finally {
      setBusy(null);
    }
  }

  async function handleReject(alasan: string) {
    setBusy("reject");
    try {
      await reject(koperasiRef, item.barang_masuk_ref, alasan || undefined);
      setRejectOpen(false);
      onUpdated("Setoran ditolak.");
    } catch (err) {
      onError(err instanceof ApiError ? err.detail : "Gagal menolak setoran.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="rounded-xl border border-neutral-200/80 px-3.5 py-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-neutral-800">
                {item.komoditas ?? item.nama_produk ?? "Produk"}
              </span>
              <AiStatusBadge status={item.ai_verification_status} />
            </div>
            <p className="mt-0.5 text-xs text-neutral-500">
              {item.anggota_nama ?? item.anggota_ref ?? "Anggota"} ·{" "}
              {formatDate(item.tanggal_masuk)}
            </p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <button
              type="button"
              onClick={handleApprove}
              disabled={busy !== null}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {busy === "approve" ? "…" : "✓ Setujui"}
            </button>
            <button
              type="button"
              onClick={() => setRejectOpen(true)}
              disabled={busy !== null}
              className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
            >
              ✕ Tolak
            </button>
          </div>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs sm:grid-cols-4">
          <div>
            <dt className="text-neutral-400">Klaim</dt>
            <dd className="font-medium text-neutral-700">
              {item.jumlah_klaim != null
                ? `${item.jumlah_klaim} ${item.satuan ?? ""}`
                : `${item.jumlah_masuk}`}
            </dd>
          </div>
          <div>
            <dt className="text-neutral-400">Hitung visual</dt>
            <dd className="font-medium text-neutral-700">
              {item.visual_count != null
                ? `${item.visual_count} ${item.satuan ?? ""}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-neutral-400">Jumlah masuk</dt>
            <dd className="font-medium text-neutral-700">{item.jumlah_masuk}</dd>
          </div>
          <div>
            <dt className="text-neutral-400">Ref</dt>
            <dd className="truncate font-mono text-[10px] text-neutral-500">
              {item.barang_masuk_ref}
            </dd>
          </div>
        </dl>

        {item.transcript && (
          <p className="mt-2 rounded-lg bg-neutral-50 px-2.5 py-1.5 text-xs text-neutral-600">
            <span className="font-semibold text-neutral-500">Transkrip: </span>
            {item.transcript}
          </p>
        )}
        {item.gemini_notes && (
          <p className="mt-1.5 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs text-amber-800">
            <span className="font-semibold">Catatan AI: </span>
            {item.gemini_notes}
          </p>
        )}
      </div>

      <RejectModal
        open={rejectOpen}
        busy={busy === "reject"}
        onClose={() => setRejectOpen(false)}
        onConfirm={handleReject}
      />
    </>
  );
}
