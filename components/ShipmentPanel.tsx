"use client";

import { useEffect, useState } from "react";
import type { KoperasiLike, Shipment } from "@/lib/types";
import { resolveShipments, formatRemaining } from "@/lib/shipments";
import type { FocusTarget } from "./MapView";

const ROUTE_COLOR = "#eb6834";

export interface NewShipment {
  fromKoperasiId: string;
  toKoperasiId: string;
  item: string;
  durationMin: number;
}

interface ShipmentPanelProps {
  shipments: Shipment[];
  koperasiOptions: KoperasiLike[];
  onCreate: (s: NewShipment) => void;
  onRemove: (id: string) => void;
  onFocus: (target: FocusTarget) => void;
}

export default function ShipmentPanel({
  shipments,
  koperasiOptions,
  onCreate,
  onRemove,
  onFocus,
}: ShipmentPanelProps) {
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [item, setItem] = useState("");
  const [durationMin, setDurationMin] = useState(2);
  const [now, setNow] = useState(() => Date.now());

  const hasMoving = shipments.some(
    (s) => Date.now() < s.departAt + s.durationMs
  );

  useEffect(() => {
    if (!hasMoving) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [hasMoving]);

  const views = resolveShipments(shipments, koperasiOptions, now);
  const canSend =
    fromId !== "" && toId !== "" && fromId !== toId && item.trim() !== "";

  const selectCls =
    "w-full rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100";

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSend) return;
    onCreate({ fromKoperasiId: fromId, toKoperasiId: toId, item: item.trim(), durationMin });
    setItem("");
  }

  return (
    <section className="rounded-xl border border-orange-200/70 bg-orange-50/50 p-3">
      <h2 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-orange-600">
        🚚 Pengiriman antar koperasi
      </h2>

      {koperasiOptions.length < 2 ? (
        <p className="text-xs text-neutral-400">
          Minimal perlu 2 koperasi di peta.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-1.5">
          <div className="grid grid-cols-2 gap-1.5">
            <select
              className={selectCls}
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
            >
              <option value="">Dari koperasi…</option>
              {koperasiOptions.map((k) => (
                <option key={k.id} value={k.id} disabled={k.id === toId}>
                  {k.name}
                </option>
              ))}
            </select>
            <select
              className={selectCls}
              value={toId}
              onChange={(e) => setToId(e.target.value)}
            >
              <option value="">Ke koperasi…</option>
              {koperasiOptions.map((k) => (
                <option key={k.id} value={k.id} disabled={k.id === fromId}>
                  {k.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-1.5">
            <input
              className="min-w-0 flex-1 rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
              value={item}
              onChange={(e) => setItem(e.target.value)}
              placeholder="Barang yang dikirim, cth: Beras 1 ton"
            />
            <select
              className="w-24 shrink-0 rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-xs outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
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
            className="w-full rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-neutral-300"
          >
            🚚 Kirim sekarang
          </button>
        </form>
      )}

      {views.length > 0 && (
        <div className="mt-2.5 space-y-1.5">
          {views.map((v) => (
            <div
              key={v.shipment.id}
              className="rounded-lg border border-neutral-200/80 bg-white px-2.5 py-2 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  onClick={() =>
                    onFocus({
                      id: v.shipment.id,
                      lat: v.pos[0],
                      lng: v.pos[1],
                    })
                  }
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="truncate text-xs font-semibold text-neutral-800">
                    {v.arrived ? "📦" : "🚚"} {v.shipment.item}
                  </div>
                  <div className="truncate text-[11px] text-neutral-500">
                    {v.from.name} → {v.to.name} · {v.distanceKm.toFixed(2)} km
                  </div>
                </button>
                <button
                  onClick={() => onRemove(v.shipment.id)}
                  className="shrink-0 rounded-full px-1.5 text-xs text-neutral-300 hover:bg-red-50 hover:text-red-600"
                  aria-label="Hapus pengiriman"
                >
                  ✕
                </button>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-neutral-100">
                  <div
                    className="h-1.5 rounded-full transition-[width] duration-500 ease-linear"
                    style={{
                      width: `${Math.round(v.t * 100)}%`,
                      background: v.arrived ? "#0ca30c" : ROUTE_COLOR,
                    }}
                  />
                </div>
                <span className="w-14 shrink-0 text-right text-[10px] font-semibold tabular-nums text-neutral-500">
                  {v.arrived ? "Tiba 🎉" : `${formatRemaining(v.remainingMs)}`}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
