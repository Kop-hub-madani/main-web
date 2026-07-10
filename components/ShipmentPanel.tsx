"use client";

import { useEffect, useState, useMemo } from "react";
import type { KoperasiLike, Shipment, FeedbackPoint } from "@/lib/types";
import { resolveShipments, formatRemaining } from "@/lib/shipments";
import type { FocusTarget } from "./MapView";
import { haversineKm } from "@/lib/geo";
import { sdCache } from "@/lib/api/koperasi";

const ROUTE_COLOR = "#eb6834";

export interface NewShipment {
  fromKoperasiId: string;
  toKoperasiId: string;
  item: string;
  /** Jumlah barang; kosong = dianggap cukup memenuhi demand yang cocok. */
  qty?: number;
  unit?: string;
  durationMin: number;
}

interface ShipmentPanelProps {
  shipments: Shipment[];
  koperasiOptions: KoperasiLike[];
  feedback: FeedbackPoint[];
  onCreate: (s: NewShipment) => void;
  onRemove: (id: string) => void;
  onFocus: (target: FocusTarget) => void;
  defaultFromId?: string;
}

export default function ShipmentPanel({
  shipments,
  koperasiOptions,
  feedback,
  onCreate,
  onRemove,
  onFocus,
  defaultFromId,
}: ShipmentPanelProps) {
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [item, setItem] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("kg");
  const [durationMin, setDurationMin] = useState(2);
  const [now, setNow] = useState(() => Date.now());

  const hasMoving = shipments.some(
    (s) => Date.now() < s.departAt + s.durationMs
  );

  useEffect(() => {
    if (defaultFromId) {
      setFromId(defaultFromId);
    }
  }, [defaultFromId]);

  useEffect(() => {
    if (!hasMoving) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [hasMoving]);

  const allProductOptions = useMemo(() => {
    const set = new Set<string>();
    for (const k of koperasiOptions) {
      if (k.products) {
        for (const p of k.products) {
          if (p) set.add(p);
        }
      }
    }
    if (set.size === 0) {
      ["Beras", "Minyak goreng", "Gula", "Telur", "Gas LPG 3kg"].forEach((p) => set.add(p));
    }
    return Array.from(set).sort();
  }, [koperasiOptions]);

  const availableProducts = useMemo(() => {
    const sourceKop = koperasiOptions.find((k) => k.id === fromId);
    if (sourceKop && sourceKop.products && sourceKop.products.length > 0) {
      return sourceKop.products;
    }
    return allProductOptions;
  }, [fromId, koperasiOptions, allProductOptions]);

  const getProductInventory = useMemo(() => {
    return (kopId: string, pName: string) => {
      // 1. Check in sdCache (for API cooperatives and matched local supplies)
      const sd = sdCache.get(kopId);
      if (sd) {
        const item = sd.top_surplus.find(
          (p) => (p.nama_produk ?? "").toLowerCase() === pName.toLowerCase()
        );
        if (item && item.surplus > 0) {
          return { type: "surplus" as const, qty: item.surplus, unit: item.unit ?? "pcs" };
        }
        const dem = sd.top_demand.find(
          (p) => (p.nama_produk ?? "").toLowerCase() === pName.toLowerCase()
        );
        if (dem && dem.surplus < 0) {
          return { type: "demand" as const, qty: Math.abs(dem.surplus), unit: dem.unit ?? "pcs" };
        }
      }

      // 2. Check in feedback (for local cooperatives matching)
      const kopObj = koperasiOptions.find((k) => k.id === kopId);
      if (kopObj) {
        const matches = feedback.filter(
          (f) =>
            f.kind === "supply" &&
            f.item.toLowerCase() === pName.toLowerCase() &&
            f.status !== "rejected"
        );
        if (matches.length > 0) {
          let sum = 0;
          let unit = "pcs";
          for (const f of matches) {
            const d = haversineKm(kopObj.lat, kopObj.lng, f.lat, f.lng);
            if (d <= 5) {
              sum += f.qty;
              unit = f.unit;
            }
          }
          if (sum > 0) {
            return { type: "surplus" as const, qty: sum, unit };
          }
        }

        const demMatches = feedback.filter(
          (f) =>
            f.kind === "demand" &&
            f.item.toLowerCase() === pName.toLowerCase() &&
            f.status !== "rejected"
        );
        if (demMatches.length > 0) {
          let sum = 0;
          let unit = "pcs";
          for (const f of demMatches) {
            const d = haversineKm(kopObj.lat, kopObj.lng, f.lat, f.lng);
            if (d <= 5) {
              sum += f.qty;
              unit = f.unit;
            }
          }
          if (sum > 0) {
            return { type: "demand" as const, qty: sum, unit };
          }
        }
      }
      return null;
    };
  }, [koperasiOptions, feedback]);

  const views = resolveShipments(shipments, koperasiOptions, now);
  const canSend =
    fromId !== "" && toId !== "" && fromId !== toId && item.trim() !== "";

  const selectCls =
    "w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs outline-none transition-all duration-200 hover:border-neutral-300 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    const qtyNum = Number(qty);
    onCreate({
      fromKoperasiId: fromId,
      toKoperasiId: toId,
      item: item.trim(),
      qty: qty.trim() !== "" && qtyNum > 0 ? qtyNum : undefined,
      unit: unit.trim() || undefined,
      durationMin,
    });
    setItem("");
    setQty("");
  }

  return (
    <div className="space-y-5">
      {koperasiOptions.length < 2 ? (
        <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-center">
          <p className="text-xs text-neutral-500 font-medium">
            Minimal perlu 2 koperasi di peta untuk melakukan pengiriman.
          </p>
        </div>
      ) : (
        <form onSubmit={submit} className="rounded-2xl border border-neutral-100 bg-neutral-50/50 p-4 space-y-3 shadow-xs">
          <div className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400">
            Kirim Barang Baru
          </div>
          <div className="flex flex-col gap-2 md:grid md:grid-cols-2">
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-neutral-500 block px-0.5">Dari</span>
              <select
                className={selectCls}
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
              >
                <option value="">Pilih asal…</option>
                {koperasiOptions.map((k) => (
                  <option key={k.id} value={k.id} disabled={k.id === toId}>
                    {k.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-neutral-500 block px-0.5">Ke</span>
              <select
                className={selectCls}
                value={toId}
                onChange={(e) => setToId(e.target.value)}
              >
                <option value="">Pilih tujuan…</option>
                {koperasiOptions.map((k) => (
                  <option key={k.id} value={k.id} disabled={k.id === fromId}>
                    {k.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-neutral-500 block px-0.5">Barang</span>
            <select
              className={selectCls}
              value={item}
              onChange={(e) => setItem(e.target.value)}
            >
              <option value="">Pilih barang…</option>
              {availableProducts.map((p) => {
                const inv = fromId ? getProductInventory(fromId, p) : null;
                const label = inv && inv.type === "surplus"
                  ? `${p} (Surplus +${inv.qty} ${inv.unit})`
                  : inv && inv.type === "demand"
                  ? `${p} (Butuh ${inv.qty} ${inv.unit})`
                  : p;
                return (
                  <option key={p} value={p}>
                    {label}
                  </option>
                );
              })}
            </select>
            {item && fromId && (() => {
              const inv = getProductInventory(fromId, item);
              if (inv && inv.type === "surplus") {
                return (
                  <div className="mt-1.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-100/50 px-2.5 py-1.5 rounded-xl flex items-center gap-1 shadow-inner">
                    <span>💡 Rekomendasi Ekspor:</span>
                    <span>Surplus +{inv.qty} {inv.unit} terdeteksi di koperasi asal.</span>
                  </div>
                );
              }
              if (inv && inv.type === "demand") {
                return (
                  <div className="mt-1.5 text-[10px] font-bold text-red-600 bg-red-50 border border-red-100/50 px-2.5 py-1.5 rounded-xl flex items-center gap-1 shadow-inner">
                    <span>⚠️ Peringatan Defisit:</span>
                    <span>Koperasi asal butuh {inv.qty} {inv.unit} (Jangan diekspor!).</span>
                  </div>
                );
              }
              return null;
            })()}
          </div>
          <div className="flex flex-col gap-2 md:grid md:grid-cols-2">
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-neutral-500 block px-0.5">
                Jumlah <span className="font-normal text-neutral-400">(opsional)</span>
              </span>
              <input
                type="number"
                min="0"
                step="any"
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs outline-none transition-all duration-200 hover:border-neutral-300 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10"
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                placeholder="cth: 500"
              />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-semibold text-neutral-500 block px-0.5">Satuan</span>
              <select
                className={selectCls}
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
              >
                <option value="kg">kg</option>
                <option value="kuintal">kuintal</option>
                <option value="ton">ton</option>
                <option value="liter">liter</option>
                <option value="butir">butir</option>
                <option value="ekor">ekor</option>
                <option value="karung">karung</option>
                <option value="unit">unit</option>
              </select>
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-neutral-500 block px-0.5">Durasi</span>
            <select
              className={selectCls}
              value={durationMin}
              onChange={(e) => setDurationMin(Number(e.target.value))}
            >
              <option value={1}>1 menit</option>
              <option value={2}>2 menit</option>
              <option value={5}>5 menit</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={!canSend}
            className="w-full mt-1 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-500/10 transition-all duration-200 hover:from-orange-600 hover:to-amber-600 focus:ring-4 focus:ring-orange-500/20 disabled:cursor-not-allowed disabled:from-neutral-200 disabled:to-neutral-200 disabled:text-neutral-400 disabled:shadow-none cursor-pointer"
          >
            Kirim Sekarang
          </button>
        </form>
      )}

      {views.length > 0 && (
        <div className="space-y-3">
          <div className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400 px-1">
            Daftar Pengiriman ({views.length})
          </div>
          <div className="space-y-2">
            {views.map((v) => (
              <div
                key={v.shipment.id}
                className="rounded-xl border border-neutral-100 bg-white p-3.5 shadow-sm transition hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() =>
                      onFocus({
                        id: v.shipment.id,
                        lat: v.pos[0],
                        lng: v.pos[1],
                      })
                    }
                    className="min-w-0 flex-1 text-left group cursor-pointer bg-transparent border-0 p-0"
                  >
                    <div className="truncate text-xs font-bold text-neutral-800 group-hover:text-orange-600 transition-colors">
                      {v.arrived ? "📦" : "🚚"} {v.shipment.item}
                    </div>
                    <div className="text-[11px] text-neutral-500 mt-1.5 leading-relaxed break-words font-medium">
                      {v.from.name} <span className="text-neutral-400 font-normal">→</span> {v.to.name}
                    </div>
                    <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                      Jarak: {v.distanceKm.toFixed(2)} km
                    </div>
                  </button>
                  {v.arrived ? (
                    <button
                      onClick={() => onRemove(v.shipment.id)}
                      className="shrink-0 rounded-lg p-1 text-neutral-400 hover:bg-red-50 hover:text-red-600 transition cursor-pointer border-0 bg-transparent font-extrabold text-sm"
                      aria-label="Hapus pengiriman"
                    >
                      ✕
                    </button>
                  ) : (
                    <span
                      className="shrink-0 p-1 text-orange-500/80 select-none cursor-default text-xs"
                      title="Pengiriman dalam perjalanan (tidak dapat dibatalkan)"
                    >
                      🔒
                    </span>
                  )}
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100">
                    <div
                      className="h-1.5 rounded-full transition-[width] duration-500 ease-linear"
                      style={{
                        width: `${Math.round(v.t * 100)}%`,
                        background: v.arrived
                          ? "linear-gradient(90deg, #10b981, #059669)"
                          : "linear-gradient(90deg, #f97316, #d97706)",
                      }}
                    />
                  </div>
                  <span className={`w-14 shrink-0 text-right text-[10px] font-bold tabular-nums ${v.arrived ? 'text-emerald-600' : 'text-neutral-500'}`}>
                    {v.arrived ? "Tiba 🎉" : `${formatRemaining(v.remainingMs)}`}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
