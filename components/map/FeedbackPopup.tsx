"use client";

import { useState } from "react";
import type { FeedbackPoint } from "@/lib/types";
import type { DemandMatch } from "@/lib/geo";
import type { DemandFulfillment } from "@/lib/fulfillment";
import type { PublicKoperasiMarker } from "@/lib/api/koperasi";
import type { NewShipment } from "../ShipmentPanel";
import { findNearestSupply, type SupplySource } from "@/lib/recommend";

interface FeedbackPopupProps {
  f: FeedbackPoint;
  match?: DemandMatch;
  fulfillmentInfo?: DemandFulfillment;
  allKoperasi: PublicKoperasiMarker[];
  onCreateShipment?: (s: NewShipment) => void;
  isAdmin?: boolean;
  onDelete: () => void;
}

export default function FeedbackPopup({
  f,
  match,
  fulfillmentInfo,
  allKoperasi,
  onCreateShipment,
  isAdmin = false,
  onDelete,
}: FeedbackPopupProps) {
  const isDemand = f.kind === "demand";
  const [sources, setSources] = useState<Map<string, SupplySource> | null>(null);
  const [loadingSources, setLoadingSources] = useState(false);
  const [sentKeys, setSentKeys] = useState<Set<string>>(new Set());

  const hasDelivered = fulfillmentInfo && fulfillmentInfo.deliveredQty > 0;
  const originalQty = hasDelivered
    ? Math.round((f.qty + fulfillmentInfo.deliveredQty) * 100) / 100
    : f.qty;

  async function handleFindSupply() {
    if (!match) return;
    setLoadingSources(true);
    try {
      const needProduct = {
        produk_sample_id: null,
        nama_produk: f.item,
        unit: f.unit,
        stok: 0,
        total_masuk: 0,
        total_keluar: 0,
        surplus: -f.qty,
        status: "defisit" as const,
        is_komoditas_desa: false,
        nilai_potensi_desa: null,
      };
      const allKopMarkers = allKoperasi || [];
      const res = await findNearestSupply(
        {
          ref: match.koperasi.id,
          name: match.koperasi.name,
          lat: match.koperasi.lat,
          lng: match.koperasi.lng,
          status: "Approved",
          category: null,
          form: null,
          address: null,
          postalCode: null,
          initialCapital: null,
          about: null,
        },
        [needProduct],
        allKopMarkers
      );
      setSources(res);
    } catch (err) {
      console.error("Gagal mencari pasokan untuk demand:", err);
    } finally {
      setLoadingSources(false);
    }
  }

  function handleSend(source: SupplySource) {
    if (!match) return;
    const qtyToSend = Math.min(source.product.surplus, f.qty);
    onCreateShipment?.({
      fromKoperasiId: source.koperasi.ref,
      toKoperasiId: match.koperasi.id,
      item: f.item,
      qty: qtyToSend > 0 ? qtyToSend : undefined,
      unit: f.unit,
      durationMin: 2,
    });
    setSentKeys((prev) => new Set(prev).add(source.koperasi.ref));
  }

  return (
    <div className="min-w-56 text-[13px] leading-snug">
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
        <span className="font-bold text-neutral-800">{f.item}</span> —{" "}
        <span className="font-extrabold text-neutral-900">{f.qty} {f.unit}</span>
        {hasDelivered && (
          <span className="text-[10px] text-neutral-500 block mt-0.5 font-medium">
            (Sisa dari kebutuhan awal: {originalQty} {f.unit})
          </span>
        )}
      </div>
      <div className="text-neutral-600">Kategori: {f.category}</div>
      {f.contributor && (
        <div className="text-neutral-600">Oleh: {f.contributor}</div>
      )}
      {f.notes && <div className="mt-1 italic text-neutral-500">{f.notes}</div>}
      
      {isDemand && match && (
        <div className="mt-1.5 rounded bg-blue-50 px-2 py-1 text-[12px] text-blue-800">
          🏪 Koperasi terdekat: <b>{match.koperasi.name}</b> ({match.distanceKm.toFixed(2)} km)
        </div>
      )}

      {isDemand && match && !sources && (
        <button
          onClick={handleFindSupply}
          disabled={loadingSources}
          className="mt-2.5 w-full rounded-xl bg-blue-600 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/10 hover:bg-blue-700 transition disabled:opacity-60 cursor-pointer border-0"
        >
          {loadingSources
            ? "⏳ Mencari pasokan terdekat…"
            : "🔍 Cari koperasi yang memiliki pasokan"}
        </button>
      )}

      {sources && (
        <div className="mt-3.5 space-y-2 pt-2.5 border-t border-neutral-100">
          <div className="text-[10px] font-extrabold uppercase tracking-widest text-blue-600 px-0.5">
            🚚 Jalur distribusi tersedia
          </div>
          {sources.size === 0 ? (
            <div className="text-[11px] text-neutral-400 italic px-0.5">
              Tidak ada koperasi terdekat yang surplus produk ini.
            </div>
          ) : (
            <div className="space-y-1.5">
              {Array.from(sources.values()).map((src) => {
                const isSent = sentKeys.has(src.koperasi.ref);
                return (
                  <div
                    key={src.koperasi.ref}
                    className="flex items-center justify-between gap-2 rounded-xl border border-blue-100/30 bg-blue-50/10 p-2 shadow-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-neutral-800">
                        {src.koperasi.name}
                      </div>
                      <div className="text-[10px] text-neutral-500 font-mono mt-0.5">
                        Jarak: {src.distanceKm.toFixed(1)} km · Pasokan: +{src.product.surplus} {src.product.unit ?? ""}
                      </div>
                    </div>
                    {isSent ? (
                      <span className="shrink-0 text-[10px] font-bold text-emerald-600">
                        Berangkat 🚚
                      </span>
                    ) : (
                      <button
                        onClick={() => handleSend(src)}
                        className="shrink-0 rounded-lg bg-neutral-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-neutral-800 transition cursor-pointer border-0"
                      >
                        Kirim
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <button
        onClick={onDelete}
        className="mt-3.5 w-full rounded-xl border border-red-200 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 transition cursor-pointer bg-white"
      >
        Hapus Laporan
      </button>
    </div>
  );
}
