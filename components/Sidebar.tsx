"use client";

import { useMemo } from "react";
import type { AppData, EntityKind } from "@/lib/types";
import { CATEGORIES } from "@/lib/types";
import type { DemandMatch } from "@/lib/geo";
import type { HeatMode, LayerToggles, FocusTarget } from "./MapView";
import ShipmentPanel, { type NewShipment } from "./ShipmentPanel";

const DEMAND_COLOR = "#e34948";
const SUPPLY_COLOR = "#1baf7a";

interface SidebarProps {
  data: AppData;
  matches: DemandMatch[];
  layers: LayerToggles;
  heatMode: HeatMode;
  addMode: EntityKind | null;
  onToggleLayer: (key: keyof LayerToggles) => void;
  onHeatMode: (mode: HeatMode) => void;
  onAddMode: (kind: EntityKind | null) => void;
  onFocus: (target: FocusTarget) => void;
  onReset: () => void;
  onCreateShipment: (s: NewShipment) => void;
  onRemoveShipment: (id: string) => void;
}

function StatTile({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: number;
  sub?: string;
  accent: string;
}) {
  return (
    <div className="rounded-xl border border-neutral-200/80 bg-white px-3 py-2 shadow-sm">
      <div className="flex items-center gap-1.5">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: accent }}
        />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
          {label}
        </span>
      </div>
      <div className="mt-0.5 text-2xl font-bold leading-none text-neutral-900">
        {value}
      </div>
      {sub && <div className="mt-1 text-[11px] text-neutral-400">{sub}</div>}
    </div>
  );
}

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: React.ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[13px] text-neutral-700 hover:bg-neutral-50">
      <span>{label}</span>
      <span
        className={`relative inline-flex h-[18px] w-8 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-emerald-500" : "bg-neutral-300"
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="peer sr-only"
        />
        <span
          className={`inline-block h-[14px] w-[14px] transform rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[16px]" : "translate-x-[2px]"
          }`}
        />
      </span>
    </label>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
      {children}
    </h2>
  );
}

export default function Sidebar({
  data,
  matches,
  layers,
  heatMode,
  addMode,
  onToggleLayer,
  onHeatMode,
  onAddMode,
  onFocus,
  onReset,
  onCreateShipment,
  onRemoveShipment,
}: SidebarProps) {
  const demands = data.feedback.filter((f) => f.kind === "demand");
  const supplies = data.feedback.filter((f) => f.kind === "supply");

  const byCategory = useMemo(() => {
    const rows = CATEGORIES.map((cat) => {
      const d = demands
        .filter((f) => f.category === cat)
        .reduce((s, f) => s + f.qty, 0);
      const sVal = supplies
        .filter((f) => f.category === cat)
        .reduce((s, f) => s + f.qty, 0);
      return { cat, demand: d, supply: sVal };
    }).filter((r) => r.demand > 0 || r.supply > 0);
    const max = Math.max(1, ...rows.map((r) => Math.max(r.demand, r.supply)));
    return { rows, max };
  }, [demands, supplies]);

  const addButtons: { kind: EntityKind; label: string; active: string; idle: string }[] = [
    {
      kind: "koperasi",
      label: "🏪 Koperasi",
      active: "border-blue-600 bg-blue-600 text-white shadow-md shadow-blue-200",
      idle: "border-blue-200 bg-blue-50 text-blue-700 hover:border-blue-300 hover:bg-blue-100",
    },
    {
      kind: "demand",
      label: "🔴 Demand",
      active: "border-red-600 bg-red-600 text-white shadow-md shadow-red-200",
      idle: "border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100",
    },
    {
      kind: "supply",
      label: "🟢 Supply",
      active:
        "border-emerald-600 bg-emerald-600 text-white shadow-md shadow-emerald-200",
      idle: "border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-300 hover:bg-emerald-100",
    },
  ];

  return (
    <aside className="pointer-events-auto flex max-h-[calc(100dvh-2rem)] w-[350px] flex-col overflow-hidden rounded-2xl border border-neutral-200/70 bg-white/95 shadow-2xl backdrop-blur-md">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-4 text-white">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-lg">
            🗺️
          </span>
          <div>
            <h1 className="text-[15px] font-bold leading-tight">
              Peta Koperasi Desa
            </h1>
            <p className="text-xs text-emerald-100">
              Supply · Demand · Produk terverifikasi
            </p>
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {/* Tambah data */}
        <section>
          <SectionTitle>Tambah ke peta</SectionTitle>
          <div className="grid grid-cols-3 gap-2">
            {addButtons.map((b) => (
              <button
                key={b.kind}
                onClick={() => onAddMode(addMode === b.kind ? null : b.kind)}
                className={`rounded-xl border px-2 py-2 text-xs font-semibold transition-all ${
                  addMode === b.kind ? b.active : b.idle
                }`}
              >
                {addMode === b.kind ? "✕ Batal" : `+ ${b.label}`}
              </button>
            ))}
          </div>
          {addMode && (
            <p className="mt-2 flex items-center gap-1.5 rounded-xl bg-neutral-900 px-3 py-2 text-xs font-medium text-white">
              <span className="animate-pulse">📍</span> Klik lokasi di peta
              untuk menempatkan{" "}
              {addMode === "koperasi" ? "koperasi" : addMode}.
            </p>
          )}
        </section>

        {/* Statistik */}
        <section className="grid grid-cols-3 gap-2">
          <StatTile
            label="Koperasi"
            value={data.koperasi.length}
            sub={`${data.koperasi.filter((k) => k.verified).length} terverifikasi`}
            accent="#2a78d6"
          />
          <StatTile
            label="Demand"
            value={demands.length}
            sub="laporan"
            accent={DEMAND_COLOR}
          />
          <StatTile
            label="Supply"
            value={supplies.length}
            sub="laporan"
            accent={SUPPLY_COLOR}
          />
        </section>

        {/* Pengiriman antar koperasi */}
        <ShipmentPanel
          data={data}
          onCreate={onCreateShipment}
          onRemove={onRemoveShipment}
          onFocus={onFocus}
        />

        {/* Demand vs supply per kategori */}
        <section className="rounded-xl border border-neutral-200/80 bg-neutral-50/60 p-3">
          <div className="flex items-baseline justify-between">
            <SectionTitle>Demand vs Supply</SectionTitle>
            <div className="flex items-center gap-2.5 text-[10px] text-neutral-500">
              <span className="flex items-center gap-1">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: DEMAND_COLOR }}
                />
                Demand
              </span>
              <span className="flex items-center gap-1">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: SUPPLY_COLOR }}
                />
                Supply
              </span>
            </div>
          </div>
          <div className="mt-1 space-y-2.5">
            {byCategory.rows.length === 0 && (
              <p className="text-xs text-neutral-400">Belum ada laporan.</p>
            )}
            {byCategory.rows.map((r) => (
              <div key={r.cat}>
                <div className="mb-1 text-xs font-semibold text-neutral-700">
                  {r.cat}
                </div>
                <div className="space-y-1">
                  {(["demand", "supply"] as const).map((kind) => {
                    const val = r[kind];
                    const pct = (val / byCategory.max) * 100;
                    return (
                      <div key={kind} className="flex items-center gap-1.5">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-200/70">
                          <div
                            className="h-2 rounded-full transition-all"
                            style={{
                              width: `${Math.max(pct, val > 0 ? 3 : 0)}%`,
                              background:
                                kind === "demand" ? DEMAND_COLOR : SUPPLY_COLOR,
                            }}
                          />
                        </div>
                        <span className="w-10 text-right text-[11px] font-medium tabular-nums text-neutral-600">
                          {val}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-neutral-400">
            Total volume laporan (satuan bervariasi).
          </p>
        </section>

        {/* Layer & heatmap */}
        <section>
          <SectionTitle>Tampilan peta</SectionTitle>
          <div className="-mx-2 space-y-0.5">
            {(
              [
                ["koperasi", "🏪 Koperasi"],
                ["demand", "🔴 Titik demand"],
                ["supply", "🟢 Titik supply"],
                ["zones", "🟥 Zona demand (area merah)"],
                ["connections", "🔗 Garis demand → koperasi"],
              ] as [keyof LayerToggles, string][]
            ).map(([key, label]) => (
              <Switch
                key={key}
                checked={layers[key]}
                onChange={() => onToggleLayer(key)}
                label={label}
              />
            ))}
          </div>
          <div className="mt-3">
            <div className="mb-1.5 text-xs font-semibold text-neutral-600">
              🔥 Heatmap
            </div>
            <div className="inline-flex rounded-full bg-neutral-100 p-0.5">
              {(
                [
                  ["none", "Mati"],
                  ["demand", "Demand"],
                  ["supply", "Supply"],
                ] as [HeatMode, string][]
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  onClick={() => onHeatMode(mode)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                    heatMode === mode
                      ? "bg-neutral-900 text-white shadow"
                      : "text-neutral-500 hover:text-neutral-800"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Koneksi demand -> koperasi */}
        <section>
          <SectionTitle>Demand ↔ Koperasi terdekat</SectionTitle>
          <div className="space-y-1.5">
            {matches.length === 0 && (
              <p className="text-xs text-neutral-400">
                Belum ada demand / koperasi.
              </p>
            )}
            {matches.map((m) => (
              <button
                key={m.demand.id}
                onClick={() =>
                  onFocus({
                    id: m.demand.id,
                    lat: m.demand.lat,
                    lng: m.demand.lng,
                  })
                }
                className="block w-full rounded-xl border border-neutral-200/80 bg-white px-3 py-2 text-left text-xs shadow-sm transition hover:-translate-y-px hover:border-emerald-300 hover:shadow"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-neutral-800">
                    {m.demand.item}
                  </span>
                  <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {m.distanceKm.toFixed(2)} km
                  </span>
                </div>
                <div className="mt-0.5 text-neutral-500">
                  {m.demand.qty} {m.demand.unit} → 🏪 {m.koperasi.name}
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="flex items-center justify-between border-t border-neutral-200/70 px-4 py-2.5">
        <button
          onClick={onReset}
          className="text-[11px] font-medium text-neutral-400 underline-offset-2 transition hover:text-red-600 hover:underline"
        >
          ↺ Reset data demo
        </button>
        <a
          href="/admin"
          className="rounded-full bg-neutral-900 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-neutral-700"
        >
          👤 Admin Koperasi
        </a>
      </div>
    </aside>
  );
}
