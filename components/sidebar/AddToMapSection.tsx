"use client";

import type { EntityKind } from "@/lib/types";
import { SectionTitle } from "./shared";

interface AddToMapSectionProps {
  addMode: EntityKind | null;
  onAddMode: (kind: EntityKind | null) => void;
}

const ADD_BUTTONS: {
  kind: EntityKind;
  label: string;
  active: string;
  idle: string;
}[] = [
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

export default function AddToMapSection({
  addMode,
  onAddMode,
}: AddToMapSectionProps) {
  return (
    <section>
      <SectionTitle>Tambah ke peta</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        {ADD_BUTTONS.map((b) => (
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
          <span className="animate-pulse">📍</span> Klik lokasi di peta untuk
          menempatkan {addMode === "koperasi" ? "koperasi" : addMode}.
        </p>
      )}
    </section>
  );
}
