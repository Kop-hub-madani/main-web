"use client";

import { useState } from "react";
import { ApiError } from "@/lib/api/client";
import { approve, reject } from "@/lib/api/setoran";
import type { PendingSetoranItem } from "@/lib/api/types";
import { formatDate } from "@/lib/api/utils";
import { IconCheck, IconX } from "./icons";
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
      <article className="rounded-xl border border-admin-border bg-admin-surface p-4 transition duration-200 hover:border-admin-accent/30">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold text-admin-ink">
                {item.komoditas ?? item.nama_produk ?? "Produk"}
              </h3>
              <AiStatusBadge status={item.ai_verification_status} />
            </div>
            <p className="mt-1 text-sm text-admin-muted">
              {item.anggota_nama ?? item.anggota_ref ?? "Anggota"} ·{" "}
              {formatDate(item.tanggal_masuk)}
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={handleApprove}
              disabled={busy !== null}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-admin-accent px-3.5 py-2 text-xs font-semibold text-white transition duration-200 hover:bg-admin-accent-hover disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
            >
              <IconCheck />
              {busy === "approve" ? "Memproses…" : "Setujui"}
            </button>
            <button
              type="button"
              onClick={() => setRejectOpen(true)}
              disabled={busy !== null}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-600 transition duration-200 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
            >
              <IconX />
              Tolak
            </button>
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-admin-muted">Klaim</dt>
            <dd className="mt-0.5 font-medium tabular-nums text-admin-ink">
              {item.jumlah_klaim != null
                ? `${item.jumlah_klaim} ${item.satuan ?? ""}`
                : `${item.jumlah_masuk}`}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-admin-muted">Hitung visual</dt>
            <dd className="mt-0.5 font-medium tabular-nums text-admin-ink">
              {item.visual_count != null
                ? `${item.visual_count} ${item.satuan ?? ""}`
                : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-admin-muted">Jumlah masuk</dt>
            <dd className="mt-0.5 font-medium tabular-nums text-admin-ink">
              {item.jumlah_masuk}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-xs text-admin-muted">Ref</dt>
            <dd className="mt-0.5 truncate font-mono text-xs text-admin-muted">
              {item.barang_masuk_ref}
            </dd>
          </div>
        </dl>

        {item.transcript && (
          <p className="mt-3 rounded-lg bg-admin-bg px-3 py-2 text-sm text-admin-ink">
            <span className="font-medium text-admin-muted">Transkrip: </span>
            {item.transcript}
          </p>
        )}
        {item.gemini_notes && (
          <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span className="font-medium">Catatan AI: </span>
            {item.gemini_notes}
          </p>
        )}
      </article>

      <RejectModal
        open={rejectOpen}
        busy={busy === "reject"}
        onClose={() => setRejectOpen(false)}
        onConfirm={handleReject}
      />
    </>
  );
}
