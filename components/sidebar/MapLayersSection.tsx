"use client";

import type { HeatMode, LayerToggles } from "../MapView";
import { SectionTitle } from "./shared";

interface MapLayersSectionProps {
  layers: LayerToggles;
  heatMode: HeatMode;
  onToggleLayer: (key: keyof LayerToggles) => void;
  onHeatMode: (mode: HeatMode) => void;
}

const LAYER_LABELS: [keyof LayerToggles, string][] = [
  ["publicKoperasi", "🏪 Koperasi resmi (API)"],
  ["koperasi", "🏪 Koperasi tambahan (lokal)"],
  ["demand", "🔴 Titik demand"],
  ["supply", "🟢 Titik supply"],
  ["zones", "🟥 Zona demand (area merah)"],
  ["connections", "🔗 Garis demand → koperasi"],
];

const HEAT_MODES: [HeatMode, string][] = [
  ["none", "Mati"],
  ["demand", "Demand"],
  ["supply", "Supply"],
];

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

export default function MapLayersSection({
  layers,
  heatMode,
  onToggleLayer,
  onHeatMode,
}: MapLayersSectionProps) {
  return (
    <section>
      <SectionTitle>Tampilan peta</SectionTitle>
      <div className="-mx-2 space-y-0.5">
        {LAYER_LABELS.map(([key, label]) => (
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
          {HEAT_MODES.map(([mode, label]) => (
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
  );
}
