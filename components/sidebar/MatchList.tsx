"use client";

import type { DemandMatch } from "@/lib/geo";
import type { FocusTarget } from "../MapView";
import { SectionTitle } from "./shared";

interface MatchListProps {
  matches: DemandMatch[];
  onFocus: (target: FocusTarget) => void;
}

export default function MatchList({ matches, onFocus }: MatchListProps) {
  return (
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
  );
}
