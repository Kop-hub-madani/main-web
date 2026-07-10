"use client";

import type { FeedbackPoint } from "@/lib/types";
import type { DemandMatch } from "@/lib/geo";

export default function FeedbackPopup({
  f,
  match,
  onDelete,
}: {
  f: FeedbackPoint;
  match?: DemandMatch;
  onDelete: () => void;
}) {
  const isDemand = f.kind === "demand";
  return (
    <div className="min-w-52 text-[13px] leading-snug">
      <div className="font-semibold text-sm">
        {isDemand ? "🔴 Demand (kebutuhan)" : "🟢 Supply (pasokan)"}
      </div>
      <div
        className={`mt-0.5 inline-block rounded-full px-1.5 py-px text-[11px] font-medium ${
          f.status === "approved"
            ? "bg-emerald-100 text-emerald-700"
            : "bg-amber-100 text-amber-700"
        }`}
      >
        {f.status === "approved"
          ? "✓ Terverifikasi admin"
          : "⏳ Menunggu verifikasi admin"}
      </div>
      <div className="mt-1">
        <span className="font-medium">{f.item}</span> — {f.qty} {f.unit}
      </div>
      <div className="text-neutral-600">Kategori: {f.category}</div>
      {f.contributor && (
        <div className="text-neutral-600">Oleh: {f.contributor}</div>
      )}
      {f.notes && <div className="mt-1 italic text-neutral-500">{f.notes}</div>}
      {isDemand && match && (
        <div className="mt-1.5 rounded bg-blue-50 px-2 py-1 text-[12px] text-blue-800">
          🏪 Koperasi terdekat: <b>{match.koperasi.name}</b> (
          {match.distanceKm.toFixed(2)} km)
        </div>
      )}
      <button
        onClick={onDelete}
        className="mt-2 rounded border border-red-200 px-2 py-0.5 text-[11px] text-red-600 hover:bg-red-50"
      >
        Hapus
      </button>
    </div>
  );
}
