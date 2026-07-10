"use client";

import type { EntityKind } from "@/lib/types";
import { SectionTitle } from "./shared";

interface AddToMapSectionProps {
  addMode: EntityKind | null;
  onAddMode: (kind: EntityKind | null) => void;
}

interface AddButton {
  kind: EntityKind;
  label: string;
  icon: React.ReactNode;
  activeClass: string;
  idleClass: string;
}

export default function AddToMapSection({
  addMode,
  onAddMode,
}: AddToMapSectionProps) {
  const buttons: AddButton[] = [
    {
      kind: "koperasi",
      label: "Koperasi",
      icon: (
        <span className="flex h-4 w-4 items-center justify-center rounded bg-blue-100 text-[10px] text-blue-700 font-bold shrink-0">
          🏪
        </span>
      ),
      activeClass: "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-600/15",
      idleClass: "border-neutral-200 bg-white text-neutral-700 hover:border-blue-300 hover:bg-blue-50/30 hover:text-blue-600",
    },
    {
      kind: "demand",
      label: "Demand",
      icon: <span className="h-2 w-2 rounded-full bg-red-500 shrink-0 shadow-sm" />,
      activeClass: "bg-red-600 text-white border-red-600 shadow-lg shadow-red-600/15",
      idleClass: "border-neutral-200 bg-white text-neutral-700 hover:border-red-300 hover:bg-red-50/30 hover:text-red-600",
    },
    {
      kind: "supply",
      label: "Supply",
      icon: <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0 shadow-sm" />,
      activeClass: "bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-600/15",
      idleClass: "border-neutral-200 bg-white text-neutral-700 hover:border-emerald-300 hover:bg-emerald-50/30 hover:text-emerald-600",
    },
  ];

  return (
    <section className="space-y-2">
      <SectionTitle>Tambah ke peta</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        {buttons.map((b) => {
          const isSelected = addMode === b.kind;
          return (
            <button
              key={b.kind}
              onClick={() => onAddMode(isSelected ? null : b.kind)}
              className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 px-1 text-xs font-bold transition-all duration-200 cursor-pointer ${
                isSelected ? b.activeClass : b.idleClass
              }`}
            >
              {!isSelected && b.icon}
              <span>{isSelected ? "✕ Batal" : b.label}</span>
            </button>
          );
        })}
      </div>
      {addMode && (
        <div className="mt-2.5 flex items-start gap-2.5 rounded-xl bg-neutral-900/95 p-3 text-xs font-semibold text-white shadow-md animate-fade-in">
          <span className="animate-pulse text-sm">📍</span>
          <div className="leading-normal">
            Pilih lokasi pada peta untuk menambahkan{" "}
            <span className="font-extrabold underline decoration-neutral-500 underline-offset-2">
              {addMode === "koperasi" ? "Koperasi Baru" : addMode}
            </span>.
          </div>
        </div>
      )}
    </section>
  );
}
