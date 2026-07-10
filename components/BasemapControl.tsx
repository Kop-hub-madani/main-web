"use client";

import { useState } from "react";
import { BASEMAPS, type Basemap } from "@/lib/basemaps";

interface BasemapControlProps {
  active: Basemap;
  onChange: (b: Basemap) => void;
}

export default function BasemapControl({
  active,
  onChange,
}: BasemapControlProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-2">
      {open && (
        <div className="w-44 overflow-hidden rounded-2xl border border-neutral-200/70 bg-white/95 shadow-2xl backdrop-blur-md">
          <div className="px-3 pb-1 pt-2.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
            Tipe peta
          </div>
          <ul className="pb-1.5">
            {BASEMAPS.map((b) => (
              <li key={b.id}>
                <button
                  onClick={() => {
                    onChange(b);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-[13px] transition ${
                    active.id === b.id
                      ? "bg-emerald-50 font-semibold text-emerald-700"
                      : "text-neutral-700 hover:bg-neutral-50"
                  }`}
                >
                  <span>{b.emoji}</span>
                  <span className="flex-1">{b.label}</span>
                  {active.id === b.id && <span className="text-xs">✓</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-full border border-neutral-200/70 bg-white/95 px-3.5 py-2 text-xs font-semibold text-neutral-700 shadow-xl backdrop-blur-md transition hover:bg-neutral-50"
      >
        {active.emoji} {active.label}
        <span className="text-[9px] text-neutral-400">▼</span>
      </button>
    </div>
  );
}
