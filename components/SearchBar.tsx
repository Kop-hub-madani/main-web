"use client";

import { useMemo, useRef, useState } from "react";
import type { AppData, UserLocation } from "@/lib/types";
import { searchEntities, type SearchResult } from "@/lib/search";
import { tanyaKoperasi, type PublicKoperasiMarker, fetchProductSupplyDemand, type ProductRankingItem } from "@/lib/api/koperasi";
import { ApiError } from "@/lib/api/client";
import type { TanyaKoperasiResponse } from "@/lib/api/types";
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
  "demand apa di sekitar sini?",
  "produk apa yang paling laris di koperasi ini?",
  "yang lagi supply ikan dimana",
];

/** Label sumber data AI agar lebih ramah dibaca ("produk_terlaris" → "produk terlaris"). */
function sumberLabel(s: string): string {
  return s.replaceAll("_", " ");
}

interface SearchBarProps {
  data: AppData;
  publicKoperasi: PublicKoperasiMarker[];
  /** Koperasi resmi yang terakhir dibuka popup-nya di peta (target Tanya AI). */
  selectedKoperasi: PublicKoperasiMarker | null;
  /** Posisi GPS pengguna — acuan urutan jarak ("demand terdekat"). */
  userLocation: UserLocation | null;
  onFocus: (target: FocusTarget) => void;
  onProductSearch?: (items: ProductRankingItem[] | null, query: string) => void;
}

export default function SearchBar({
  data,
  publicKoperasi,
  selectedKoperasi,
  userLocation,
  onFocus,
  onProductSearch,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<TanyaKoperasiResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiTarget, setAiTarget] = useState<PublicKoperasiMarker | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // Menangkal balapan: hanya jawaban dari permintaan terakhir yang dipakai.
  const askSeq = useRef(0);

  // Titik acuan jarak: GPS pengguna; kalau GPS mati, koperasi yang dipilih.
  const origin = useMemo(
    () =>
      userLocation
        ? { lat: userLocation.lat, lng: userLocation.lng }
        : selectedKoperasi
          ? { lat: selectedKoperasi.lat, lng: selectedKoperasi.lng }
          : null,
    [userLocation, selectedKoperasi]
  );

  const results = useMemo(
    () =>
      query.trim() ? searchEntities(query, data, publicKoperasi, origin) : [],
    [query, data, publicKoperasi, origin]
  );

  const koperasiByRef = useMemo(
    () => new Map(publicKoperasi.map((k) => [k.ref, k])),
    [publicKoperasi]
  );

  function pick(r: SearchResult) {
    onFocus({ id: r.id, lat: r.lat, lng: r.lng });
    setOpen(false);
    inputRef.current?.blur();
  }

  /**
   * Koperasi tujuan pertanyaan AI: koperasi resmi yang namanya cocok dengan
   * kata kunci pencarian; kalau tidak ada, koperasi yang sedang dipilih di peta.
   */
  function resolveAskTarget(): PublicKoperasiMarker | null {
    const hit = results.find(
      (r) => r.kind === "koperasi" && koperasiByRef.has(r.id)
    );
    if (hit) return koperasiByRef.get(hit.id) ?? null;
    return selectedKoperasi;
  }

  async function askAi() {
    const pertanyaan = query.trim();
    if (pertanyaan.length < 3 || aiLoading) return;

    const target = resolveAskTarget();
    if (!target) {
      setAiAnswer(null);
      setAiTarget(null);
      setAiError(
        "Pilih dulu koperasinya: klik marker koperasi di peta, atau sebutkan namanya di pertanyaan."
      );
      return;
    }

    const seq = ++askSeq.current;
    setAiLoading(true);
    setAiError(null);
    setAiAnswer(null);
    setAiTarget(target);
    try {
      const res = await tanyaKoperasi(target.ref, pertanyaan);
      if (seq !== askSeq.current) return;
      setAiAnswer(res);
      onFocus({ id: target.ref, lat: target.lat, lng: target.lng });
    } catch (err) {
      if (seq !== askSeq.current) return;
      setAiError(
        err instanceof ApiError
          ? err.detail
          : "Gagal menghubungi layanan AI, coba lagi."
      );
    } finally {
      if (seq === askSeq.current) setAiLoading(false);
    }
  }

  function clearAi() {
    askSeq.current++;
    setAiLoading(false);
    setAiAnswer(null);
    setAiError(null);
    setAiTarget(null);
    onProductSearch?.(null, "");
  }

  async function submitQuery() {
    const q = query.trim();
    if (!q) return;

    setAiLoading(true);
    setAiError(null);
    setAiAnswer(null);
    onProductSearch?.(null, "");

    try {
      const prodRes = await fetchProductSupplyDemand(q, "supply", 10, 0);
      if (prodRes && prodRes.items && prodRes.items.length > 0) {
        onProductSearch?.(prodRes.items, q);
        setAiLoading(false);
        setOpen(false);
        inputRef.current?.blur();
        return;
      }
    } catch (err) {
      console.warn("Gagal mencari produk supply-demand:", err);
    }

    const namedKop = results.find(
      (r) => r.kind === "koperasi" && koperasiByRef.has(r.id)
    );
    const feedbackHit = results.find((r) => r.kind !== "koperasi");
    if (!namedKop && feedbackHit) {
      pick(feedbackHit);
      setAiLoading(false);
      return;
    }
    await askAi();
  }

  function formatKm(km: number): string {
    return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
  }

  const showAiPanel = aiLoading || aiAnswer !== null || aiError !== null;

  return (
    <div className="pointer-events-auto relative w-[min(560px,calc(100vw-2rem))]">
      <div className="absolute bottom-full left-0 right-0 mb-2 space-y-2">
        {/* Panel jawaban AI — tetap tampil walau input tidak fokus */}
        {showAiPanel && (
          <div className="overflow-hidden rounded-2xl border border-emerald-200/70 bg-white/95 shadow-2xl backdrop-blur-md">
            <div className="flex items-start justify-between gap-3 px-4 pt-3">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                  ✨ Jawaban AI
                </div>
                {(aiAnswer?.nama_koperasi ?? aiTarget?.name) && (
                  <div className="truncate text-xs font-semibold text-neutral-500">
                    {aiAnswer?.nama_koperasi ?? aiTarget?.name}
                  </div>
                )}
              </div>
              <button
                onMouseDown={(e) => e.preventDefault()}
                onClick={clearAi}
                className="shrink-0 rounded-full px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
                aria-label="Tutup jawaban AI"
              >
                ✕
              </button>
            </div>

            <div className="px-4 pb-3 pt-2">
              {aiLoading && (
                <p className="animate-pulse text-sm text-neutral-500">
                  Menanyakan ke AI…
                </p>
              )}

              {aiError && <p className="text-sm text-red-600">{aiError}</p>}

              {aiAnswer && (
                <>
                  <p className="text-xs italic text-neutral-400">
                    “{aiAnswer.pertanyaan}”
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-neutral-800">
                    {aiAnswer.jawaban}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {aiAnswer.sumber_data.map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
                      >
                        {sumberLabel(s)}
                      </span>
                    ))}
                    {aiAnswer.confidence !== null && (
                      <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[10px] font-semibold text-neutral-500">
                        yakin {Math.round(aiAnswer.confidence * 100)}%
                      </span>
                    )}
                    {aiAnswer.model && (
                      <span className="ml-auto text-[10px] text-neutral-400">
                        {aiAnswer.model}
                      </span>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {/* Panel hasil pencarian — terbuka ke atas karena bar ada di bawah */}
        {open && query.trim() !== "" && (
          <div className="overflow-hidden rounded-2xl border border-neutral-200/70 bg-white/95 shadow-2xl backdrop-blur-md">
            {results.length === 0 ? (
              <div className="p-2 space-y-1">
                <p className="px-3 py-1.5 text-xs text-neutral-500">
                  Tidak ada hasil pencarian peta untuk &ldquo;{query}&rdquo;.
                </p>
                <button
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={askAi}
                  className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left rounded-xl bg-emerald-50/50 hover:bg-emerald-50 transition border-0 cursor-pointer w-full"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-emerald-800">
                      ✨ Tanya AI tentang &ldquo;{query}&rdquo;
                    </div>
                    <div className="text-xs text-emerald-600/80">
                      Tanyakan seputar data koperasi terkait pertanyaan ini
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-300/30">
                    AI ASK
                  </span>
                </button>
              </div>
            ) : (
              <ul className="max-h-72 divide-y divide-neutral-100 overflow-y-auto">
                {/* Opsi Tanya AI Langsung */}
                <li>
                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={askAi}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left bg-emerald-50/40 hover:bg-emerald-50 transition border-0 cursor-pointer w-full"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-emerald-800">
                        ✨ Tanya AI tentang &ldquo;{query}&rdquo;
                      </div>
                      <div className="text-xs text-emerald-600/80">
                        Tanyakan seputar data koperasi terkait pertanyaan ini
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 border border-emerald-300/30">
                      AI ASK
                    </span>
                  </button>
                </li>
                {results.map((r) => (
                  <li key={`${r.kind}-${r.id}`}>
                    <button
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pick(r)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-emerald-50/60 border-0 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-neutral-800">
                          {r.label}
                        </div>
                        <div className="truncate text-xs text-neutral-500">
                          {r.sub}
                          {r.distanceKm !== undefined && (
                            <span className="font-semibold text-emerald-700">
                              {" "}
                              · 📍 {formatKm(r.distanceKm)}
                            </span>
                          )}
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
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-neutral-200/70 bg-white/95 p-3 shadow-2xl backdrop-blur-md">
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
            {selectedKoperasi && (
              <span className="w-full pt-1 text-[11px] text-neutral-400">
                Tanya AI tentang:{" "}
                <span className="font-semibold text-emerald-700">
                  {selectedKoperasi.name}
                </span>
              </span>
            )}
            {!userLocation && (
              <span className="w-full pt-1 text-[11px] text-neutral-400">
                💡 Nyalakan 📍 (kanan bawah) agar hasil diurutkan dari
                lokasimu.
              </span>
            )}
          </div>
        )}
      </div>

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
            if (e.key === "Enter") submitQuery();
          }}
          placeholder='Cari: "yang lagi supply ikan dimana?"'
          className="w-full bg-transparent py-1 text-sm text-neutral-800 placeholder:text-neutral-400 focus:outline-none"
        />
        {query && (
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              setQuery("");
              onProductSearch?.(null, "");
              inputRef.current?.focus();
            }}
            className="rounded-full px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            aria-label="Bersihkan"
          >
            ✕
          </button>
        )}
        <button
          onMouseDown={(e) => e.preventDefault()}
          onClick={submitQuery}
          disabled={aiLoading || query.trim().length < 3}
          className="shrink-0 rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-neutral-700 disabled:cursor-default disabled:opacity-60"
        >
          {aiLoading ? "Bertanya…" : "Cari"}
        </button>
      </div>
    </div>
  );
}
