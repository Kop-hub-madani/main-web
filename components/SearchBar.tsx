"use client";

import { useMemo, useRef, useState } from "react";
import type { AppData } from "@/lib/types";
import { searchEntities, type SearchResult } from "@/lib/search";
import type { PublicKoperasiMarker } from "@/lib/api/koperasi";
import type { FocusTarget } from "./MapView";

const KIND_BADGE: Record<
  SearchResult["kind"],
  { label: string; cls: string }
> = {
  koperasi: { label: "🏪 Koperasi", cls: "bg-blue-50 text-blue-700" },
  demand: { label: "🔴 Demand", cls: "bg-red-50 text-red-700" },
  supply: { label: "🟢 Supply", cls: "bg-emerald-50 text-emerald-700" },
};

const SUGGESTIONS = [
  "yang lagi supply ikan dimana",
  "siapa butuh telur",
  "koperasi pertanian",
];

interface SearchBarProps {
  data: AppData;
  publicKoperasi: PublicKoperasiMarker[];
  onFocus: (target: FocusTarget) => void;
}

export default function SearchBar({
  data,
  publicKoperasi,
  onFocus,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(
    () => (query.trim() ? searchEntities(query, data, publicKoperasi) : []),
    [query, data, publicKoperasi]
  );

  function pick(r: SearchResult) {
    onFocus({ id: r.id, lat: r.lat, lng: r.lng });
    setOpen(false);
    inputRef.current?.blur();
  }

  return (
    <div className="pointer-events-auto relative w-[min(560px,calc(100vw-2rem))]">
      {/* Panel hasil — terbuka ke atas karena bar ada di bawah */}
      {open && query.trim() !== "" && (
        <div className="absolute bottom-full left-0 right-0 mb-2 overflow-hidden rounded-2xl border border-neutral-200/70 bg-white/95 shadow-2xl backdrop-blur-md">
          {results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-neutral-400">
              Tidak ada hasil untuk “{query}”.
            </p>
          ) : (
            <ul className="max-h-72 divide-y divide-neutral-100 overflow-y-auto">
              {results.map((r) => (
                <li key={`${r.kind}-${r.id}`}>
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pick(r)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-emerald-50/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-neutral-800">
                        {r.label}
                      </div>
                      <div className="truncate text-xs text-neutral-500">
                        {r.sub}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${KIND_BADGE[r.kind].cls}`}
                    >
                      {KIND_BADGE[r.kind].label}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Chips saran saat kosong */}
      {open && query.trim() === "" && (
        <div className="absolute bottom-full left-0 right-0 mb-2 flex flex-wrap gap-1.5 rounded-2xl border border-neutral-200/70 bg-white/95 p-3 shadow-2xl backdrop-blur-md">
          <span className="w-full text-[10px] font-bold uppercase tracking-widest text-neutral-400">
            Coba cari
          </span>
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setQuery(s)}
              className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs text-neutral-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-2 rounded-full border border-neutral-200/70 bg-white/95 py-1.5 pl-4 pr-1.5 shadow-2xl backdrop-blur-md">
        <span className="text-base">🔍</span>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setOpen(false);
              inputRef.current?.blur();
            }
            if (e.key === "Enter" && results.length > 0) pick(results[0]);
          }}
          placeholder='Cari: "yang lagi supply ikan dimana?"'
          className="w-full bg-transparent py-1 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none"
        />
        {query && (
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="rounded-full px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            aria-label="Bersihkan"
          >
            ✕
          </button>
        )}
        <span className="hidden shrink-0 rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white sm:block">
          {results.length > 0 ? `${results.length} hasil` : "Cari"}
        </span>
      </div>
    </div>
  );
}
