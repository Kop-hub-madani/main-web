"use client";

import { useMemo } from "react";
import type { FeedbackPoint } from "@/lib/types";
import { CATEGORIES } from "@/lib/types";
import { DEMAND_COLOR, SUPPLY_COLOR, SectionTitle } from "./shared";

interface DemandSupplyChartProps {
  demands: FeedbackPoint[];
  supplies: FeedbackPoint[];
}

export default function DemandSupplyChart({
  demands,
  supplies,
}: DemandSupplyChartProps) {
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

  return (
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
  );
}
