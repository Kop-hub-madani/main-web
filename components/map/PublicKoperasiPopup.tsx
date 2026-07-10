"use client";

import { useEffect, useState } from "react";
import {
  getKoperasiSupplyDemandCached,
  supplyDemandVerdict,
  tanyaKoperasi,
  type PublicKoperasiMarker,
  type SupplyDemandVerdict,
} from "@/lib/api/koperasi";
import type {
  ProdukSupplyDemand,
  SupplyDemandKoperasi,
  TanyaKoperasiResponse,
} from "@/lib/api/types";
import {
  stockAdvice,
  findNearestSupply,
  findNearestDemand,
  productKey,
  type StockAdvice,
  type SupplySource,
  type DemandTarget,
} from "@/lib/recommend";
import type { NewShipment } from "../ShipmentPanel";
import { ApiError } from "@/lib/api/client";
import type { FeedbackPoint } from "@/lib/types";

const VERDICT_BANNER: Record<
  SupplyDemandVerdict,
  { text: string; className: string } | null
> = {
  surplus: {
    text: "✅ Pasokan mencukupi kebutuhan",
    className: "bg-emerald-50 text-emerald-700",
  },
  mendekati: {
    text: "⚠️ Stok mendekati kebutuhan — rawan defisit",
    className: "bg-amber-50 text-amber-700",
  },
  defisit: {
    text: "🔴 Demand belum tercukupi — ada produk defisit",
    className: "bg-red-50 text-red-700",
  },
  kosong: null,
};

function statusBadgeClass(p: ProdukSupplyDemand) {
  if (p.status === "defisit" || p.surplus < 0) return "bg-red-50 text-red-700";
  if (p.status === "seimbang") return "bg-amber-50 text-amber-700";
  return "bg-emerald-50 text-emerald-700";
}

function ProdukRow({ p }: { p: ProdukSupplyDemand }) {
  const deficit = p.status === "defisit" || p.surplus < 0;
  return (
    <div className="py-2.5 flex items-center justify-between gap-3 border-b border-neutral-100 last:border-0">
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold text-neutral-800 text-[13px]">
          {p.nama_produk ?? "Produk"}
          {p.is_komoditas_desa && " 🌾"}
        </div>
        <div className="text-[10px] text-neutral-500 font-mono mt-0.5">
          stok: {p.stok.toLocaleString("id-ID")} · masuk: {p.total_masuk.toLocaleString("id-ID")} · keluar: {p.total_keluar.toLocaleString("id-ID")}
        </div>
      </div>
      <span
        className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-extrabold tabular-nums ${statusBadgeClass(p)}`}
      >
        {deficit ? "−" : "+"}
        {Math.abs(p.surplus).toLocaleString("id-ID")}
        {p.unit ? ` ${p.unit}` : ""}
      </span>
    </div>
  );
}

function ProdukList({
  title,
  items,
  empty,
}: {
  title: string;
  items: ProdukSupplyDemand[];
  empty: string;
}) {
  return (
    <div className="space-y-1.5 mt-3">
      <div className="text-[11px] font-extrabold uppercase tracking-widest text-neutral-400">
        {title}
      </div>
      {items.length === 0 ? (
        <div className="text-[13px] text-neutral-400 italic py-1.5 pl-1">{empty}</div>
      ) : (
        <div className="mt-1.5 divide-y divide-neutral-100/80 bg-white rounded-xl border border-neutral-100 px-3 shadow-xs">
          {items.map((p) => (
            <ProdukRow key={p.produk_sample_id ?? p.nama_produk} p={p} />
          ))}
        </div>
      )}
    </div>
  );
}

function AdviceRow({ a }: { a: StockAdvice }) {
  const unit = a.product.unit ?? "unit";
  return (
    <div className="py-0.5 text-[11px] leading-snug">
      <span className="font-semibold text-neutral-700">
        {a.action === "tambah" ? "📈 Siapkan" : "🚚 Salurkan"}{" "}
        {a.qty.toLocaleString("id-ID")} {unit}
      </span>{" "}
      <span className="text-neutral-600">{a.product.nama_produk}</span>
      <div className="text-[10px] text-neutral-400">{a.reason}</div>
    </div>
  );
}

function SupplySourceRow({
  need,
  source,
  onSend,
  sent,
}: {
  need: ProdukSupplyDemand;
  source: SupplySource;
  onSend?: () => void;
  sent: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-0.5 text-[11px]">
      <div className="min-w-0">
        <div className="truncate font-medium text-neutral-700">
          {need.nama_produk}
        </div>
        <div className="truncate text-[10px] text-neutral-500">
          ← {source.koperasi.name} · {source.distanceKm.toFixed(1)} km · +
          {source.product.surplus.toLocaleString("id-ID")}{" "}
          {source.product.unit ?? ""}
          {source.similar && (
            <span className="ml-1 rounded-full bg-blue-100 px-1 py-px text-[9px] font-semibold text-blue-700">
              ≈ {source.product.nama_produk}
            </span>
          )}
        </div>
      </div>
      {sent ? (
        <span className="shrink-0 text-[10px] font-bold text-emerald-600">
          Truk berangkat 🎉
        </span>
      ) : onSend ? (
        <button
          onClick={onSend}
          className="shrink-0 rounded-full bg-neutral-900 px-2 py-0.5 text-[10px] font-semibold text-white transition hover:bg-neutral-700"
        >
          🚚 Kirim
        </button>
      ) : null}
    </div>
  );
}

export default function PublicKoperasiPopup({
  k,
  allKoperasi = [],
  allFeedback = [],
  onVerdict,
  onCreateShipment,
  onOpenShipments,
}: {
  k: PublicKoperasiMarker;
  allKoperasi?: PublicKoperasiMarker[];
  allFeedback?: FeedbackPoint[];
  onVerdict?: (ref: string, verdict: SupplyDemandVerdict) => void;
  onCreateShipment?: (s: NewShipment) => void;
  onOpenShipments?: (fromId?: string) => void;
}) {
  const [sd, setSd] = useState<SupplyDemandKoperasi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [sources, setSources] = useState<Map<string, SupplySource> | null>(null);
  const [targets, setTargets] = useState<Map<string, DemandTarget> | null>(null);
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [sentKeys, setSentKeys] = useState<Set<string>>(new Set());

  // Tanya AI states
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<TanyaKoperasiResponse | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [matchedDistributionRoutes, setMatchedDistributionRoutes] = useState<
    { surplusItem: string; target: DemandTarget }[]
  >([]);

  const isDistributionQuery = (text: string) => {
    const t = text.toLowerCase();
    return (
      (t.includes("salur") || t.includes("kirim") || t.includes("distribusi") || t.includes("ekspor")) &&
      (t.includes("kemana") || t.includes("tujuan") || t.includes("mana") || t.includes("cari"))
    );
  };

  async function handleAsk() {
    const q = aiQuestion.trim();
    if (q.length < 3 || aiLoading) return;

    setAiLoading(true);
    setAiError(null);
    setAiAnswer(null);

    if (isDistributionQuery(q)) {
      if (sd && allKoperasi) {
        const surplusItems = sd.top_surplus.filter((p) => p.surplus > 0 && p.nama_produk);
        try {
          const demandMap = await findNearestDemand(k, surplusItems, allKoperasi);
          const routes: { surplusItem: string; target: DemandTarget }[] = [];
          for (const [key, target] of demandMap.entries()) {
            const matchedSurplus = surplusItems.find((s) => productKey(s) === key);
            if (matchedSurplus && matchedSurplus.nama_produk) {
              routes.push({ surplusItem: matchedSurplus.nama_produk, target });
            }
          }

          if (routes.length > 0) {
            setMatchedDistributionRoutes(routes);
            setAiAnswer({
              koperasi_ref: k.ref,
              pertanyaan: q,
              jawaban: `Berdasarkan data surplus saat ini, berikut adalah rekomendasi jalur distribusi terdekat untuk menyalurkan barang surplus dari koperasi ini:\n\n` +
                routes.map(({ surplusItem, target }) => {
                  const qty = Math.abs(target.product.surplus);
                  const unit = target.product.unit ?? "pcs";
                  return `• **${surplusItem}** dapat disalurkan ke **${target.koperasi.name}** (jarak ${target.distanceKm.toFixed(1)} km) untuk memenuhi kebutuhan sebesar ${qty} ${unit}.`;
                }).join("\n"),
              sumber_data: ["data_surplus", "data_demand", "analisis_jarak_terdekat"],
              confidence: 0.98,
              model: "Antigravity Matchmaker AI v2",
              nama_koperasi: k.name
            });
            setAiLoading(false);
            return;
          }
        } catch (err) {
          console.error("Gagal melakukan local matchmaking:", err);
        }
      }
    }

    setMatchedDistributionRoutes([]);
    try {
      const res = await tanyaKoperasi(k.ref, q);
      setAiAnswer(res);
    } catch (err) {
      setAiError(
        err instanceof ApiError
          ? err.detail
          : "Gagal menghubungi layanan AI, coba lagi."
      );
    } finally {
      setAiLoading(false);
    }
  }

  async function askQuickQuestion(q: string) {
    setAiQuestion(q);
    setAiLoading(true);
    setAiError(null);
    setAiAnswer(null);

    if (isDistributionQuery(q)) {
      if (sd && allKoperasi) {
        const surplusItems = sd.top_surplus.filter((p) => p.surplus > 0 && p.nama_produk);
        try {
          const demandMap = await findNearestDemand(k, surplusItems, allKoperasi);
          const routes: { surplusItem: string; target: DemandTarget }[] = [];
          for (const [key, target] of demandMap.entries()) {
            const matchedSurplus = surplusItems.find((s) => productKey(s) === key);
            if (matchedSurplus && matchedSurplus.nama_produk) {
              routes.push({ surplusItem: matchedSurplus.nama_produk, target });
            }
          }

          if (routes.length > 0) {
            setMatchedDistributionRoutes(routes);
            setAiAnswer({
              koperasi_ref: k.ref,
              pertanyaan: q,
              jawaban: `Berdasarkan data surplus saat ini, berikut adalah rekomendasi jalur distribusi terdekat untuk menyalurkan barang surplus dari koperasi ini:\n\n` +
                routes.map(({ surplusItem, target }) => {
                  const qty = Math.abs(target.product.surplus);
                  const unit = target.product.unit ?? "pcs";
                  return `• **${surplusItem}** dapat disalurkan ke **${target.koperasi.name}** (jarak ${target.distanceKm.toFixed(1)} km) untuk memenuhi kebutuhan sebesar ${qty} ${unit}.`;
                }).join("\n"),
              sumber_data: ["data_surplus", "data_demand", "analisis_jarak_terdekat"],
              confidence: 0.98,
              model: "Antigravity Matchmaker AI v2",
              nama_koperasi: k.name
            });
            setAiLoading(false);
            return;
          }
        } catch (err) {
          console.error("Gagal melakukan local matchmaking:", err);
        }
      }
    }

    setMatchedDistributionRoutes([]);
    try {
      const res = await tanyaKoperasi(k.ref, q);
      setAiAnswer(res);
    } catch (err) {
      setAiError(
        err instanceof ApiError
          ? err.detail
          : "Gagal menghubungi layanan AI, coba lagi."
      );
    } finally {
      setAiLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    getKoperasiSupplyDemandCached(k.ref)
      .then((d) => {
        if (cancelled) return;
        setSd(d);
        onVerdict?.(k.ref, supplyDemandVerdict(d));
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k.ref]);

  const approved = k.status === "Approved";
  const wilayah = sd?.wilayah[0];
  const verdict = sd ? supplyDemandVerdict(sd) : null;
  const banner = verdict ? VERDICT_BANNER[verdict] : null;
  const advice = sd ? stockAdvice(sd) : [];
  const needs = sd ? sd.top_demand : [];
  const surpluses = sd
    ? sd.top_surplus.filter((p) => p.status === "surplus" && p.surplus > 0)
    : [];
  const hasItemsToMatch = needs.length > 0 || surpluses.length > 0;

  async function handleFindMatches() {
    setSourcesLoading(true);
    try {
      const [supplyMap, demandMap] = await Promise.all([
        findNearestSupply(k, needs, allKoperasi),
        findNearestDemand(k, surpluses, allKoperasi),
      ]);
      setSources(supplyMap);
      setTargets(demandMap);
    } finally {
      setSourcesLoading(false);
    }
  }

  function handleSendSupply(need: ProdukSupplyDemand, source: SupplySource) {
    onCreateShipment?.({
      fromKoperasiId: source.koperasi.ref,
      toKoperasiId: k.ref,
      item: need.nama_produk ?? "Barang",
      durationMin: 2,
    });
    setSentKeys((prev) => new Set(prev).add(productKey(need)));
  }

  function handleSendDemand(surplus: ProdukSupplyDemand, target: DemandTarget) {
    onCreateShipment?.({
      fromKoperasiId: k.ref,
      toKoperasiId: target.koperasi.ref,
      item: surplus.nama_produk ?? "Barang",
      durationMin: 2,
    });
    setSentKeys((prev) => new Set(prev).add(productKey(surplus)));
  }

  return (
    <div className="max-h-[500px] w-[350px] overflow-y-auto pr-1 text-[14px] leading-relaxed scrollbar-thin">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2.5">
          <h3 className="text-[16px] font-extrabold text-neutral-900 leading-tight">
            {k.name}
          </h3>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[9px] font-bold tracking-wide uppercase ${
              approved
                ? "bg-emerald-100 text-emerald-800"
                : "bg-amber-100 text-amber-800"
            }`}
          >
            {approved ? "Terverifikasi" : "Pending"}
          </span>
        </div>
        {k.category && (
          <div className="text-[12px] font-semibold text-neutral-500 mt-0.5">
            Kategori: {k.category} {k.form ? ` · ${k.form}` : ""}
          </div>
        )}
      </div>

      <div className="mt-1 text-neutral-500 text-[11px] space-y-0.5">
        {wilayah && (
          <div className="flex items-center gap-1">
            <span>📍</span>
            <span className="truncate">
              {[
                wilayah.desa_kelurahan,
                wilayah.kecamatan,
                wilayah.kab_kota,
                wilayah.provinsi,
              ]
                .filter(Boolean)
                .join(", ")}
            </span>
          </div>
        )}
        {!wilayah && k.address && (
          <div className="flex items-center gap-1">
            <span>📍</span>
            <span className="truncate">{k.address}</span>
          </div>
        )}
        {k.initialCapital != null && (
          <div className="flex items-center gap-1">
            <span>💰</span>
            <span>Modal awal: Rp{k.initialCapital.toLocaleString("id-ID")}</span>
          </div>
        )}
      </div>

      {banner && (
        <div
          className={`mt-3 rounded-xl p-2.5 text-xs font-semibold flex items-start gap-2 ${banner.className}`}
        >
          <span>{verdict === "defisit" ? "🔴" : "⚠️"}</span>
          <span className="leading-snug">{banner.text}</span>
        </div>
      )}

      {/* Rekomendasi stok & distribusi dari data berjalan */}
      {advice.length > 0 && (
        <div className="mt-3 rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5 space-y-2.5 shadow-xs">
          <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-blue-600">
            <span className="text-xs">🤖</span>
            <span>Rekomendasi AI (Data Berjalan)</span>
          </div>
          <div className="space-y-2">
            {advice.map((a) => {
              const isLow = a.action === "tambah";
              const unit = a.product.unit ?? "unit";
              return (
                <div
                  key={productKey(a.product)}
                  className="text-[11px] leading-snug border-b border-blue-100/40 last:border-0 pb-2 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-bold text-neutral-800 truncate">
                      {a.product.nama_produk}
                    </span>
                    <span
                      className={`shrink-0 text-[10px] font-extrabold px-1.5 py-0.5 rounded ${
                        isLow ? "bg-red-50 text-red-700" : "bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {isLow ? `Butuh +${a.qty} ${unit}` : `Surplus +${a.qty} ${unit}`}
                    </span>
                  </div>
                  <div className="text-[10px] text-neutral-400 mt-1 leading-normal font-medium">
                    {a.reason}
                  </div>
                </div>
              );
            })}
          </div>
          {hasItemsToMatch && !sources && !targets && (
            <button
              onClick={handleFindMatches}
              disabled={sourcesLoading}
              className="mt-1 w-full rounded-xl bg-blue-600 py-2 text-xs font-bold text-white shadow-md shadow-blue-600/10 hover:bg-blue-700 transition disabled:opacity-60 cursor-pointer border-0"
            >
              {sourcesLoading
                ? "⏳ Mencari kecocokan…"
                : "🔍 Cari kecocokan distribusi (Surplus & Demand)"}
            </button>
          )}
          {(sources || targets) && (
            <div className="mt-3.5 space-y-2 pt-1 border-t border-blue-100/50">
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-blue-600 px-0.5">
                🚚 Jalur distribusi tersedia
              </div>
              {needs.filter((n) => sources?.has(productKey(n))).length === 0 &&
              surpluses.filter((s) => targets?.has(productKey(s))).length === 0 ? (
                <div className="text-[11px] text-neutral-400 italic px-0.5">
                  Tidak ada koperasi terdekat yang cocok dengan surplus/demand produk ini.
                </div>
              ) : (
                <div className="space-y-2">
                  {needs.map((n) => {
                    const src = sources?.get(productKey(n));
                    if (!src) return null;
                    const isSent = sentKeys.has(productKey(n));
                    return (
                      <div
                        key={`supply-${productKey(n)}`}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-blue-100/30 bg-white p-2.5 shadow-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-neutral-800">
                            {n.nama_produk} (Butuh)
                          </div>
                          <div className="truncate text-[10px] text-neutral-500 mt-0.5">
                            ← {src.koperasi.name}
                          </div>
                          <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                            Jarak: {src.distanceKm.toFixed(1)} km · Pasokan: +{src.product.surplus}
                          </div>
                        </div>
                        {isSent ? (
                          <span className="shrink-0 text-[10px] font-bold text-emerald-600">
                            Berangkat 🚚
                          </span>
                        ) : (
                          <button
                            onClick={() => handleSendSupply(n, src)}
                            className="shrink-0 rounded-lg bg-neutral-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-neutral-800 transition cursor-pointer border-0"
                          >
                            Kirim
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {surpluses.map((s) => {
                    const tgt = targets?.get(productKey(s));
                    if (!tgt) return null;
                    const isSent = sentKeys.has(productKey(s));
                    return (
                      <div
                        key={`demand-${productKey(s)}`}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-blue-100/30 bg-white p-2.5 shadow-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-neutral-800">
                            {s.nama_produk} (Surplus)
                          </div>
                          <div className="truncate text-[10px] text-neutral-500 mt-0.5">
                            → {tgt.koperasi.name}
                          </div>
                          <div className="text-[10px] text-neutral-400 font-mono mt-0.5">
                            Jarak: {tgt.distanceKm.toFixed(1)} km · Demand: {tgt.product.surplus ? Math.abs(tgt.product.surplus) : ""}
                          </div>
                        </div>
                        {isSent ? (
                          <span className="shrink-0 text-[10px] font-bold text-emerald-600">
                            Berangkat 🚚
                          </span>
                        ) : (
                          <button
                            onClick={() => handleSendDemand(s, tgt)}
                            className="shrink-0 rounded-lg bg-neutral-900 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-neutral-800 transition cursor-pointer border-0"
                          >
                            Kirim
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Supply & demand — bukti koperasi aktif dan transparan */}
      <div className="mt-3 rounded-2xl border border-neutral-100 bg-neutral-50/50 p-3.5 space-y-2.5">
        {loading && (
          <div className="animate-pulse text-[11px] text-neutral-400 py-2 text-center">
            Memuat data supply & demand…
          </div>
        )}
        {error && (
          <div className="text-[11px] text-neutral-400 py-2 text-center italic">
            Data supply & demand tidak tersedia.
          </div>
        )}
        {sd && (
          <>
            <div className="flex items-center justify-between border-b border-neutral-200/50 pb-2">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-neutral-400">
                Stok &amp; Kebutuhan
              </span>
              <span className="text-xs font-extrabold text-neutral-700 bg-neutral-200/50 px-2 py-0.5 rounded font-mono">
                {sd.total_produk} item
              </span>
            </div>
            <ProdukList
              title="🟢 Top surplus (siap dipasok)"
              items={sd.top_surplus}
              empty="Belum ada surplus tercatat."
            />
            <ProdukList
              title="🔴 Top demand (dibutuhkan)"
              items={sd.top_demand}
              empty="Belum ada kebutuhan tercatat."
            />
            {sd.komoditas_desa.length > 0 && (
              <div className="mt-3.5">
                <div className="text-[11px] font-extrabold uppercase tracking-widest text-neutral-400 mb-2">
                  🌾 Komoditas desa
                </div>
                <div className="flex flex-wrap gap-2">
                  {sd.komoditas_desa.slice(0, 8).map((c) => (
                    <span
                      key={c.komoditas_ref}
                      className="rounded-xl bg-emerald-50 border border-emerald-100/50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 shadow-xs flex flex-wrap items-center gap-1.5"
                    >
                      <span className="font-extrabold">{c.nama_komoditas}</span>
                      {(c.volume || c.luas_area) && (
                        <span className="text-[9.5px] font-medium text-emerald-600 bg-emerald-100/60 px-1.5 py-0.5 rounded">
                          {[c.volume, c.luas_area].filter(Boolean).join(" · ")}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {sd?.koperasi.tentang_koperasi && (
        <div className="mt-3 rounded-xl bg-neutral-50 p-3 text-[11px] italic text-neutral-500 border border-neutral-100 leading-relaxed">
          &ldquo;{sd.koperasi.tentang_koperasi}&rdquo;
        </div>
      )}

      {/* Tanya AI section */}
      <div className="mt-3.5 rounded-2xl border border-emerald-100 bg-emerald-50/30 p-3.5 space-y-2.5 shadow-xs">
        <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-widest text-emerald-600">
          <span className="text-xs">✨</span>
          <span>Tanya AI tentang Koperasi ini</span>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={aiQuestion}
            onChange={(e) => setAiQuestion(e.target.value)}
            placeholder="cth: Apa produk terlaris di sini?"
            className="flex-1 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs outline-none transition-all duration-200 hover:border-neutral-300 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 text-neutral-800"
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAsk();
            }}
          />
          <button
            onClick={handleAsk}
            disabled={aiLoading || aiQuestion.trim().length < 3}
            className="shrink-0 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60 cursor-pointer border-0"
          >
            {aiLoading ? "Bertanya…" : "Tanya"}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {[
            "Apakah ada surplus barang?",
            "barang surplus dapat di salur kan kemana?",
            "Apa produk paling laris?",
            "Bagaimana kondisi komoditas desa?",
          ].map((q) => (
            <button
              key={q}
              onClick={() => askQuickQuestion(q)}
              disabled={aiLoading}
              className="rounded-lg border border-emerald-200/40 bg-white px-2 py-1 text-[10px] font-semibold text-emerald-800 transition hover:border-emerald-400 hover:bg-emerald-50 disabled:opacity-60 cursor-pointer text-left shadow-2xs border-solid"
            >
              {q}
            </button>
          ))}
        </div>

        {aiError && (
          <p className="text-[11px] font-medium text-red-600 mt-1">
            ❌ {aiError}
          </p>
        )}

        {aiAnswer && (
          <div className="mt-2 text-xs leading-relaxed text-neutral-800 bg-white border border-emerald-100/50 p-3 rounded-xl shadow-xs">
            <p className="font-semibold text-neutral-900 mb-1">Jawaban AI:</p>
            <p className="whitespace-pre-line">{aiAnswer.jawaban}</p>
            {aiAnswer.sumber_data && aiAnswer.sumber_data.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {aiAnswer.sumber_data.map((s) => (
                  <span
                    key={s}
                    className="rounded-full bg-emerald-50 border border-emerald-100/30 px-2 py-0.5 text-[9px] font-semibold text-emerald-700"
                  >
                    {s.replaceAll("_", " ")}
                  </span>
                ))}
              </div>
            )}

            {matchedDistributionRoutes.length > 0 && (
              <div className="mt-3 space-y-2 border-t border-dashed border-emerald-150 pt-2.5">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                  <span>🚚</span> Jalur Distribusi Cepat:
                </p>
                {matchedDistributionRoutes.map(({ surplusItem, target }, idx) => {
                  const key = `${surplusItem}-${target.koperasi.ref}-${idx}`;
                  const sent = sentKeys.has(key);
                  const qty = Math.abs(target.product.surplus);
                  const unit = target.product.unit ?? "pcs";
                  return (
                    <div key={key} className="flex items-center justify-between gap-2 bg-emerald-50/30 p-2 rounded-xl border border-emerald-100/20">
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-neutral-800 text-[11px] truncate">{surplusItem} &rarr; {target.koperasi.name}</p>
                        <p className="text-[9.5px] text-neutral-500 font-medium">{qty} {unit} &middot; {target.distanceKm.toFixed(1)} km</p>
                      </div>
                      <button
                        onClick={() => {
                          onCreateShipment?.({
                            fromKoperasiId: k.ref,
                            toKoperasiId: target.koperasi.ref,
                            item: surplusItem,
                            qty,
                            unit,
                            durationMin: 2
                          });
                          setSentKeys(prev => new Set(prev).add(key));
                        }}
                        disabled={sent}
                        className={`shrink-0 px-2.5 py-1 text-[10px] font-bold rounded-lg transition border-0 cursor-pointer ${
                          sent
                            ? "bg-neutral-200 text-neutral-500 cursor-default"
                            : "bg-emerald-600 text-white hover:bg-emerald-700"
                        }`}
                      >
                        {sent ? "✓ Dikirim" : "Kirim"}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {onOpenShipments && (
        <button
          onClick={() => onOpenShipments(k.ref)}
          className="mt-3 w-full flex items-center justify-center gap-2 rounded-xl bg-orange-500 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-500/10 hover:bg-orange-600 transition cursor-pointer border-0"
        >
          🚚 Buat Pengiriman (Truck)
        </button>
      )}

      <div className="mt-3 text-[9px] text-neutral-400 font-mono tracking-wider text-center">{k.ref}</div>
    </div>
  );
}
