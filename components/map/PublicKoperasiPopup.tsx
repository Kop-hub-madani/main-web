"use client";

import { useEffect, useState } from "react";
import {
  getKoperasiSupplyDemandCached,
  supplyDemandVerdict,
  type PublicKoperasiMarker,
  type SupplyDemandVerdict,
} from "@/lib/api/koperasi";
import type {
  ProdukSupplyDemand,
  SupplyDemandKoperasi,
} from "@/lib/api/types";
import {
  stockAdvice,
  findNearestSupply,
  productKey,
  type StockAdvice,
  type SupplySource,
} from "@/lib/recommend";
import type { NewShipment } from "../ShipmentPanel";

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
    <div className="py-0.5">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-medium text-neutral-700">
          {p.nama_produk ?? "Produk"}
          {p.is_komoditas_desa && " 🌾"}
        </span>
        <span
          className={`shrink-0 rounded-full px-1.5 py-px text-[10px] font-bold tabular-nums ${statusBadgeClass(p)}`}
        >
          {deficit ? "−" : "+"}
          {Math.abs(p.surplus).toLocaleString("id-ID")}
          {p.unit ? ` ${p.unit}` : ""}
        </span>
      </div>
      <div className="text-[10px] tabular-nums text-neutral-400">
        stok {p.stok.toLocaleString("id-ID")} · masuk{" "}
        {p.total_masuk.toLocaleString("id-ID")} · keluar{" "}
        {p.total_keluar.toLocaleString("id-ID")}
      </div>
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
    <div className="mt-1.5">
      <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
        {title}
      </div>
      {items.length === 0 ? (
        <div className="text-[11px] text-neutral-400">{empty}</div>
      ) : (
        <div className="mt-0.5 divide-y divide-neutral-200/60">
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
  onVerdict,
  onCreateShipment,
}: {
  k: PublicKoperasiMarker;
  allKoperasi?: PublicKoperasiMarker[];
  onVerdict?: (ref: string, verdict: SupplyDemandVerdict) => void;
  onCreateShipment?: (s: NewShipment) => void;
}) {
  const [sd, setSd] = useState<SupplyDemandKoperasi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [sources, setSources] = useState<Map<string, SupplySource> | null>(
    null
  );
  const [sourcesLoading, setSourcesLoading] = useState(false);
  const [sentKeys, setSentKeys] = useState<Set<string>>(new Set());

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
  const needs = advice
    .filter((a) => a.action === "tambah")
    .map((a) => a.product);

  async function handleFindSupply() {
    setSourcesLoading(true);
    try {
      setSources(await findNearestSupply(k, needs, allKoperasi));
    } finally {
      setSourcesLoading(false);
    }
  }

  function handleSend(need: ProdukSupplyDemand, source: SupplySource) {
    onCreateShipment?.({
      fromKoperasiId: source.koperasi.ref,
      toKoperasiId: k.ref,
      item: need.nama_produk ?? "Barang",
      durationMin: 2,
    });
    setSentKeys((prev) => new Set(prev).add(productKey(need)));
  }

  return (
    <div className="max-h-80 w-64 overflow-y-auto text-[13px] leading-snug">
      <div className="flex items-start gap-1.5 font-semibold text-sm">
        <span>{k.name}</span>
        <span
          className={`mt-0.5 shrink-0 rounded-full px-1.5 py-px text-[11px] font-medium ${
            approved
              ? "bg-emerald-100 text-emerald-700"
              : "bg-amber-100 text-amber-700"
          }`}
        >
          {approved ? "✓ Terverifikasi" : k.status ?? "Status tidak diketahui"}
        </span>
      </div>
      {k.category && (
        <div className="mt-1 text-neutral-600">
          Kategori: {k.category}
          {k.form ? ` · ${k.form}` : ""}
        </div>
      )}
      {wilayah && (
        <div className="mt-0.5 text-neutral-600">
          📍{" "}
          {[
            wilayah.desa_kelurahan,
            wilayah.kecamatan,
            wilayah.kab_kota,
            wilayah.provinsi,
          ]
            .filter(Boolean)
            .join(", ")}
        </div>
      )}
      {!wilayah && k.address && (
        <div className="mt-0.5 text-neutral-600">📍 {k.address}</div>
      )}
      {k.initialCapital != null && (
        <div className="mt-0.5 text-neutral-600">
          Modal awal: Rp{k.initialCapital.toLocaleString("id-ID")}
        </div>
      )}

      {banner && (
        <div
          className={`mt-2 rounded-lg px-2 py-1.5 text-[11px] font-semibold ${banner.className}`}
        >
          {banner.text}
        </div>
      )}

      {/* Rekomendasi stok & distribusi dari data berjalan */}
      {advice.length > 0 && (
        <div className="mt-2 rounded-lg border border-blue-200/70 bg-blue-50/50 px-2 py-1.5">
          <div className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
            🤖 Rekomendasi AI (data berjalan)
          </div>
          <div className="mt-0.5 divide-y divide-blue-100">
            {advice.map((a) => (
              <AdviceRow key={productKey(a.product)} a={a} />
            ))}
          </div>
          {needs.length > 0 && !sources && (
            <button
              onClick={handleFindSupply}
              disabled={sourcesLoading}
              className="mt-1.5 w-full rounded-full bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {sourcesLoading
                ? "Mencari pasokan terdekat…"
                : "🔍 Cari pasokan dari koperasi terdekat"}
            </button>
          )}
          {sources && (
            <div className="mt-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-500">
                🚚 Jalur distribusi tersedia
              </div>
              {needs.filter((n) => sources.has(productKey(n))).length === 0 ? (
                <div className="text-[11px] text-neutral-400">
                  Tidak ada koperasi terdekat yang surplus produk ini.
                </div>
              ) : (
                <div className="divide-y divide-blue-100">
                  {needs.map((n) => {
                    const src = sources.get(productKey(n));
                    if (!src) return null;
                    return (
                      <SupplySourceRow
                        key={productKey(n)}
                        need={n}
                        source={src}
                        sent={sentKeys.has(productKey(n))}
                        onSend={
                          onCreateShipment
                            ? () => handleSend(n, src)
                            : undefined
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Supply & demand — bukti koperasi aktif dan transparan */}
      <div className="mt-2 rounded-lg border border-neutral-200/80 bg-neutral-50/70 px-2 py-1.5">
        {loading && (
          <div className="animate-pulse text-[11px] text-neutral-400">
            Memuat data supply & demand…
          </div>
        )}
        {error && (
          <div className="text-[11px] text-neutral-400">
            Data supply & demand tidak tersedia.
          </div>
        )}
        {sd && (
          <>
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                Produk terdata
              </span>
              <span className="text-[11px] font-bold tabular-nums text-neutral-700">
                {sd.total_produk}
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
              <div className="mt-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  🌾 Komoditas desa
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {sd.komoditas_desa.slice(0, 6).map((c) => (
                    <span
                      key={c.komoditas_ref}
                      className="rounded-full bg-emerald-50 px-1.5 py-px text-[10px] font-medium text-emerald-700"
                    >
                      {c.nama_komoditas}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {sd?.koperasi.tentang_koperasi && (
        <div className="mt-1.5 line-clamp-3 text-[11px] italic text-neutral-500">
          {sd.koperasi.tentang_koperasi}
        </div>
      )}
      <div className="mt-1.5 text-[10px] text-neutral-400">{k.ref}</div>
    </div>
  );
}
