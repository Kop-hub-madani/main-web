"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import dynamic from "next/dynamic";
import type {
  AppData,
  EntityKind,
  FeedbackPoint,
  Koperasi,
  KoperasiLike,
  UserLocation,
} from "@/lib/types";
import { loadData, saveData, resetData, newId } from "@/lib/store";
import { matchDemandToKoperasi, matchSupplyToKoperasi } from "@/lib/geo";
import {
  computeDemandFulfillment,
  type FulfilledDemand,
} from "@/lib/fulfillment";
import { BASEMAPS, type Basemap } from "@/lib/basemaps";
import { fetchRoute } from "@/lib/route";
import { listAllPublicKoperasi, toPublicKoperasiMarkers, prefetchSupplyDemand, sdCache } from "@/lib/api/koperasi";
import type { PublicKoperasiMarker, SupplyDemandVerdict } from "@/lib/api/koperasi";
import { nameTokens, tokensMatch } from "@/lib/recommend";
import { getSession } from "@/lib/api/auth";
import type { HeatMode, LayerToggles, FocusTarget } from "./MapView";
import Sidebar from "./Sidebar";
import AddModal from "./AddModal";
import SearchBar from "./SearchBar";
import BasemapControl from "./BasemapControl";
import UserLocationControl from "./UserLocationControl";
import ShipmentPanel, { type NewShipment } from "./ShipmentPanel";

// Leaflet menyentuh `window`, jadi peta hanya dirender di client.
const MapView = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-neutral-100 text-sm text-neutral-500">
      Memuat peta…
    </div>
  ),
});

export default function KoperasiMapApp() {
  const [data, setData] = useState<AppData | null>(null);
  const [layers, setLayers] = useState<LayerToggles>({
    koperasi: true,
    demand: true,
    supply: true,
    connections: true,
    zones: true,
    publicKoperasi: true,
  });
  const [publicKoperasi, setPublicKoperasi] = useState<PublicKoperasiMarker[]>(
    []
  );
  const [publicKoperasiLoading, setPublicKoperasiLoading] = useState(true);
  // Verdict kecukupan pasokan per koperasi (terisi saat popup koperasi dibuka).
  const [sdVerdicts, setSdVerdicts] = useState<
    Record<string, SupplyDemandVerdict>
  >({});
  const [heatMode, setHeatMode] = useState<HeatMode>("none");
  const [addMode, setAddMode] = useState<EntityKind | null>(null);
  const [pendingLocation, setPendingLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [focus, setFocus] = useState<FocusTarget | null>(null);
  const [baseMap, setBaseMap] = useState<Basemap>(BASEMAPS[0]);
  // Koperasi resmi yang terakhir dibuka popup-nya — jadi target default
  // fitur "Tanya AI" di search bar ("produk apa yang laris di koperasi ini?").
  const [askKoperasi, setAskKoperasi] = useState<PublicKoperasiMarker | null>(
    null
  );
  const [showShipments, setShowShipments] = useState(false);
  const [shippingDefaultFromId, setShippingDefaultFromId] = useState<string>("");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    setIsAdmin(getSession() !== null);
  }, []);

  function handleOpenShipments(fromId?: string) {
    setShowShipments(true);
    setMobileSidebarOpen(false); // Close sidebar drawer when opening shipments on mobile
    if (fromId) {
      setShippingDefaultFromId(fromId);
    }
  }
  // Posisi pengguna dari GPS browser (tombol "Lokasi saya" kanan bawah).
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);

  useEffect(() => {
    setData(loadData());
    // Sinkron antar-tab: verifikasi di halaman admin langsung tampil di peta.
    const onStorage = (e: StorageEvent) => {
      if (e.key?.startsWith("koperasi-map")) setData(loadData());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  useEffect(() => {
    let cancelled = false;
    listAllPublicKoperasi()
      .then((items) => {
        if (!cancelled) {
          const markers = toPublicKoperasiMarkers(items);
          setPublicKoperasi(markers);
          
          // Prefetch summaries (throttled) and refresh state on completion
          // to populate product dropdowns. Concurrency dibatasi supaya
          // request interaktif (tanya AI, ranking produk) tidak mengantre.
          prefetchSupplyDemand(markers.map((k) => k.ref)).then(() => {
            if (!cancelled) {
              setPublicKoperasi([...markers]);
            }
          });
        }
      })
      .catch((err) => {
        console.error("Gagal memuat data koperasi publik:", err);
      })
      .finally(() => {
        if (!cancelled) setPublicKoperasiLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Gabungan koperasi resmi (API) + koperasi tambahan lokal, dipakai untuk
  // pencocokan demand, dropdown pengiriman, dan pencarian.
  const koperasiOptions: KoperasiLike[] = useMemo(() => {
    const local: KoperasiLike[] = data?.koperasi ?? [];
    const remote: KoperasiLike[] = publicKoperasi.map((k) => {
      const sd = sdCache.get(k.ref);
      const products = sd
        ? [
            ...sd.top_surplus.map((p) => p.nama_produk),
            ...sd.top_demand.map((p) => p.nama_produk),
            ...sd.komoditas_desa.map((c) => c.nama_komoditas),
          ].filter((p): p is string => typeof p === "string" && p.trim() !== "")
        : [];
      return {
        id: k.ref,
        name: k.name,
        lat: k.lat,
        lng: k.lng,
        products,
      };
    });
    return [...local, ...remote];
  }, [data?.koperasi, publicKoperasi]);

  // Toast notifications state
  interface ToastMessage {
    id: string;
    title: string;
    message: string;
    type: "success" | "info" | "warning";
  }
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const notifiedShipmentsRef = useRef<Set<string>>(new Set());

  const showToast = (title: string, message: string, type: ToastMessage["type"] = "success") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  };

  // Initialize historical completed shipments
  useEffect(() => {
    if (!data?.shipments?.length) return;
    const now = Date.now();
    for (const s of data.shipments) {
      if (now >= s.departAt + s.durationMs && !notifiedShipmentsRef.current.has(s.id)) {
        notifiedShipmentsRef.current.add(s.id);
      }
    }
  }, [data?.shipments]);

  // Monitor active shipments and notify on completion
  useEffect(() => {
    if (!data?.shipments?.length) return;
    const moving = data.shipments.filter(
      (s) => Date.now() < s.departAt + s.durationMs
    );
    if (moving.length === 0) return;

    const interval = setInterval(() => {
      const now = Date.now();
      let updated = false;

      for (const s of data.shipments) {
        if (now >= s.departAt + s.durationMs && !notifiedShipmentsRef.current.has(s.id)) {
          notifiedShipmentsRef.current.add(s.id);
          updated = true;

          const fromKop = koperasiOptions.find((k) => k.id === s.fromKoperasiId);
          const toKop = koperasiOptions.find((k) => k.id === s.toKoperasiId);
          const fromName = fromKop ? fromKop.name : "Koperasi Asal";
          const toName = toKop ? toKop.name : "Koperasi Tujuan";

          showToast(
            "🚚 Pengiriman Sampai!",
            `Logistik ${s.item} dari ${fromName} telah tiba di ${toName}.`,
            "success"
          );
        }
      }

      if (updated) {
        setData((prev) => (prev ? { ...prev } : null));
      }
    }, 500);

    return () => clearInterval(interval);
  }, [data?.shipments, koperasiOptions]);

  // Laporan yang ditolak admin tidak tampil di peta & statistik.
  const viewData = useMemo(
    () =>
      data
        ? {
            ...data,
            feedback: data.feedback.filter((f) => f.status !== "rejected"),
          }
        : null,
    [data]
  );

  // Pencocokan SEMUA demand ke koperasi terdekat (termasuk yang sudah
  // terpenuhi) — dasar perhitungan pemenuhan oleh pengiriman.
  const matchesAll = useMemo(
    () =>
      viewData ? matchDemandToKoperasi(viewData.feedback, koperasiOptions) : [],
    [viewData, koperasiOptions]
  );

  // Pemenuhan demand oleh pengiriman yang sudah tiba. Recompute terpicu
  // saat pengiriman tiba (interval monitor di atas meng-clone `data`).
  const fulfillment = useMemo(
    () => computeDemandFulfillment(matchesAll, data?.shipments ?? [], Date.now()),
    [matchesAll, data?.shipments]
  );

  // Data efektif untuk peta & statistik: demand yang sudah terpenuhi penuh
  // dikeluarkan (bukan demand lagi); yang terpenuhi sebagian jumlahnya
  // menjadi sisa kebutuhan.
  const effectiveData = useMemo(() => {
    if (!viewData) return null;
    const feedback = viewData.feedback.flatMap((f) => {
      if (f.kind !== "demand") return [f];
      const info = fulfillment.get(f.id);
      if (!info) return [f];
      if (info.fulfilled) return [];
      return [{ ...f, qty: Math.round(info.remainingQty * 100) / 100 }];
    });
    return { ...viewData, feedback };
  }, [viewData, fulfillment]);

  // Garis koneksi & zona merah hanya untuk demand yang masih aktif.
  const matches = useMemo(
    () =>
      effectiveData
        ? matchDemandToKoperasi(effectiveData.feedback, koperasiOptions)
        : [],
    [effectiveData, koperasiOptions]
  );

  // Demand terpenuhi → marker ✓ hijau di peta.
  const fulfilledDemands: FulfilledDemand[] = useMemo(() => {
    if (!viewData) return [];
    const names = new Map(koperasiOptions.map((k) => [k.id, k.name]));
    return viewData.feedback
      .filter((f) => f.kind === "demand" && fulfillment.get(f.id)?.fulfilled)
      .map((f) => {
        const info = fulfillment.get(f.id)!;
        return {
          point: f,
          info,
          fromNames: [
            ...new Set(
              info.sources.map(
                (s) => names.get(s.fromKoperasiId) ?? s.fromKoperasiId
              )
            ),
          ],
        };
      });
  }, [viewData, fulfillment, koperasiOptions]);

  const teratasiCount = useMemo(() => {
    if (!viewData) return 0;
    const activeDemands = viewData.feedback.filter((f) => f.kind === "demand");
    if (activeDemands.length === 0) return 0;

    let count = 0;
    for (const d of activeDemands) {
      // 1. Check if it has active shipments (in-progress/delivered)
      const info = fulfillment.get(d.id);
      if (info && (info.deliveredQty > 0 || info.fulfilled)) {
        count++;
        continue;
      }

      // 2. Check if there is any supplier in local cooperatives
      const fTokens = nameTokens(d.item);
      if (fTokens.length === 0) continue;

      const hasLocal = (data?.koperasi || []).some((k) =>
        k.products.some((pName) => {
          const pTokens = nameTokens(pName);
          return fTokens.some((t1) => pTokens.some((t2) => tokensMatch(t1, t2)));
        })
      );
      if (hasLocal) {
        count++;
        continue;
      }

      // 3. Check if there is any supplier in public cooperatives (via sdCache)
      const hasPublic = Array.from(sdCache.values()).some((sd) =>
        sd.top_surplus.some((p) => {
          if (p.status !== "surplus" || p.surplus <= 0) return false;
          const pTokens = nameTokens(p.nama_produk);
          return fTokens.some((t1) => pTokens.some((t2) => tokensMatch(t1, t2)));
        })
      );
      if (hasPublic) {
        count++;
      }
    }
    return count;
  }, [viewData, fulfillment, data?.koperasi, publicKoperasi]);

  // Sync local approved supply reports to public cooperatives cache (sdCache) in real time
  useEffect(() => {
    if (!viewData?.feedback || koperasiOptions.length === 0) return;

    // Restore all cached entries to pristine state first to avoid duplication
    for (const sd of sdCache.values()) {
      if ((sd as any)._pristineSurplus) {
        sd.top_surplus = JSON.parse(JSON.stringify((sd as any)._pristineSurplus));
        sd.total_produk = (sd as any)._pristineTotalProduk;
      }
    }

    // Filter only supply reports
    const activeSupplies = viewData.feedback.filter((f) => f.kind === "supply");
    if (activeSupplies.length === 0) return;

    // Match them to their nearest cooperatives
    const matchedSupplies = matchSupplyToKoperasi(activeSupplies, koperasiOptions);

    // Group by cooperative ID
    const suppliesByKop = new Map<string, FeedbackPoint[]>();
    for (const m of matchedSupplies) {
      const list = suppliesByKop.get(m.koperasi.id) || [];
      list.push(m.supply);
      suppliesByKop.set(m.koperasi.id, list);
    }

    // Apply local supply metrics to cache
    for (const [kopId, list] of suppliesByKop.entries()) {
      const sd = sdCache.get(kopId);
      if (!sd) continue;

      // Initialize pristine copy if not present
      if (!(sd as any)._pristineSurplus) {
        (sd as any)._pristineSurplus = JSON.parse(JSON.stringify(sd.top_surplus));
        (sd as any)._pristineTotalProduk = sd.total_produk;
      }

      // Restore pristine copy
      sd.top_surplus = JSON.parse(JSON.stringify((sd as any)._pristineSurplus));
      sd.total_produk = (sd as any)._pristineTotalProduk;

      // Merge local supply items
      for (const s of list) {
        const sTokens = nameTokens(s.item);
        // Find existing product in surplus
        const existing = sd.top_surplus.find((p) => {
          const pTokens = nameTokens(p.nama_produk);
          return sTokens.some((t1) => pTokens.some((t2) => tokensMatch(t1, t2)));
        });

        if (existing) {
          existing.stok += s.qty;
          existing.surplus += s.qty;
          if (existing.surplus > 0) {
            existing.status = "surplus";
          }
        } else {
          sd.top_surplus.push({
            produk_sample_id: null,
            nama_produk: s.item,
            unit: s.unit,
            stok: s.qty,
            total_masuk: s.qty,
            total_keluar: 0,
            surplus: s.qty,
            status: "surplus",
            is_komoditas_desa: false,
            nilai_potensi_desa: null,
          });
          sd.total_produk += 1;
        }
      }
    }
  }, [viewData?.feedback, koperasiOptions]);

  function update(next: AppData) {
    setData(next);
    saveData(next);
  }

  function handleAddKoperasi(k: Koperasi) {
    if (!data) return;
    update({ ...data, koperasi: [...data.koperasi, k] });
    setPendingLocation(null);
    setAddMode(null);
    setFocus({ id: k.id, lat: k.lat, lng: k.lng });
  }

  function handleAddFeedback(f: FeedbackPoint) {
    if (!data) return;
    update({ ...data, feedback: [...data.feedback, f] });
    setPendingLocation(null);
    setAddMode(null);
    setFocus({ id: f.id, lat: f.lat, lng: f.lng });
  }

  async function handleCreateShipment(s: NewShipment) {
    if (!data) return;
    // Cari di gabungan koperasi lokal + resmi (API) supaya truk juga bisa
    // jalan antar koperasi resmi (rekomendasi distribusi dari popup peta).
    const from = koperasiOptions.find((k) => k.id === s.fromKoperasiId);
    const to = koperasiOptions.find((k) => k.id === s.toKoperasiId);
    if (!from || !to) return;
    // Rute jalan asli via OSRM; truk baru berangkat setelah rute didapat
    // (fetchRoute punya fallback garis lurus kalau gagal).
    const route = await fetchRoute([from.lat, from.lng], [to.lat, to.lng]);
    update({
      ...data,
      shipments: [
        ...data.shipments,
        {
          id: newId(),
          fromKoperasiId: s.fromKoperasiId,
          toKoperasiId: s.toKoperasiId,
          item: s.item,
          qty: s.qty,
          unit: s.unit,
          departAt: Date.now(),
          durationMs: s.durationMin * 60_000,
          route,
          createdAt: Date.now(),
        },
      ],
    });
    setFocus({ id: `ship-${Date.now()}`, lat: from.lat, lng: from.lng });
  }

  function handleRemoveShipment(id: string) {
    const current = data ?? resetData();
    update({
      ...current,
      shipments: current.shipments.filter((s) => s.id !== id),
    });
  }

  function handleDelete(kind: EntityKind, id: string) {
    const current = data ?? resetData();
    if (kind === "koperasi") {
      update({ ...current, koperasi: current.koperasi.filter((k) => k.id !== id) });
    } else {
      update({ ...current, feedback: current.feedback.filter((f) => f.id !== id) });
    }
  }

  if (!data || !viewData || !effectiveData) {
    return (
      <div className="flex h-dvh w-full items-center justify-center text-sm text-neutral-500">
        Memuat data…
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <div className="absolute inset-0 z-0">
        <MapView
          data={effectiveData}
          matches={matches}
          layers={layers}
          heatMode={heatMode}
          addMode={addMode}
          focus={focus}
          baseMap={baseMap}
          publicKoperasi={publicKoperasi}
          koperasiOptions={koperasiOptions}
          sdVerdicts={sdVerdicts}
          userLocation={userLocation}
          fulfilledDemands={fulfilledDemands}
          fulfillment={fulfillment}
          onSdVerdict={(ref, verdict) =>
            setSdVerdicts((prev) =>
              prev[ref] === verdict ? prev : { ...prev, [ref]: verdict }
            )
          }
          onSelectPublicKoperasi={setAskKoperasi}
          onPickLocation={(lat, lng) => setPendingLocation({ lat, lng })}
          onDelete={handleDelete}
          onCreateShipment={handleCreateShipment}
          onRemoveShipment={handleRemoveShipment}
          onOpenShipments={handleOpenShipments}
          isAdmin={isAdmin}
        />
      </div>

      {/* Pilihan tipe peta */}
      <div className="pointer-events-none absolute right-4 top-4 z-[1000]">
        <BasemapControl active={baseMap} onChange={setBaseMap} />
      </div>

      {/* Tombol lokasi saya (GPS) — di atas kontrol zoom */}
      <div className="pointer-events-none absolute bottom-32 right-[10px] z-[1000]">
        <UserLocationControl
          onLocation={setUserLocation}
          onFirstFix={(loc) =>
            setFocus({ id: `me-${loc.updatedAt}`, lat: loc.lat, lng: loc.lng })
          }
        />
      </div>

      {/* Selected Coop preview card (mobile only, floating above search bar) */}
      {(!mobileSidebarOpen && !showShipments && askKoperasi) && (
        <div className="md:hidden fixed bottom-36 left-4 right-4 z-[5000] pointer-events-auto transition-all duration-300 max-w-md mx-auto">
          <div 
            onClick={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            className="flex flex-col gap-4 rounded-2xl border border-neutral-200/70 bg-white/95 p-5 shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 text-xl shadow-inner">
                  🏪
                </span>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-extrabold text-neutral-900 leading-snug break-words">
                    {askKoperasi.name}
                  </h4>
                  <p className="text-[11px] font-semibold text-emerald-600 mt-1">
                    {askKoperasi.category} {askKoperasi.form ? `· ${askKoperasi.form}` : ""}
                  </p>
                  <p className="text-[10px] text-neutral-400 mt-0.5 leading-snug">
                    📍 {askKoperasi.address || "Alamat tidak tersedia"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setAskKoperasi(null)}
                className="shrink-0 flex h-7 w-7 items-center justify-center rounded-full text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition cursor-pointer border-0 bg-transparent text-xs"
                aria-label="Tutup Detail"
              >
                ✕
              </button>
            </div>

            <div className="flex items-center gap-2.5 mt-1">
              <button
                onClick={() => handleOpenShipments(askKoperasi.ref)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-orange-500 py-2.5 text-xs font-bold text-white shadow-md shadow-orange-500/10 hover:bg-orange-600 transition cursor-pointer border-0"
              >
                🚚 Kirim Barang
              </button>
              <button
                onClick={() => {
                  setFocus({ id: askKoperasi.ref, lat: askKoperasi.lat, lng: askKoperasi.lng });
                }}
                className="rounded-xl border border-neutral-200 px-4 py-2.5 text-xs font-bold text-neutral-600 bg-neutral-50 hover:bg-neutral-100 transition cursor-pointer border-0"
              >
                Fokus Peta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search bar bawah */}
      <div className={`pointer-events-none absolute bottom-18 md:bottom-6 left-1/2 z-[1000] -translate-x-1/2 transition-all duration-300 ${
        (mobileSidebarOpen || showShipments) ? 'opacity-0 scale-95 pointer-events-none md:opacity-100 md:scale-100 md:pointer-events-auto' : 'opacity-100 scale-100'
      }`}>
        <SearchBar
          data={effectiveData}
          publicKoperasi={publicKoperasi}
          selectedKoperasi={askKoperasi}
          userLocation={userLocation}
          onFocus={(target) => {
            setFocus(target);
            setMobileSidebarOpen(false);
          }}
        />
      </div>

      {/* Mobile floating button to toggle drawer */}
      <div className={`
        md:hidden fixed bottom-3 left-1/2 -translate-x-1/2 z-[1000] pointer-events-auto transition-all duration-300
        ${(mobileSidebarOpen || showShipments) ? 'translate-y-24 opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}
      `}>
        <button
          onClick={() => setMobileSidebarOpen(true)}
          className="flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-[12px] font-extrabold uppercase tracking-wide text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 transition active:scale-95 cursor-pointer border-0"
        >
          📊 Daftar &amp; Analisis
        </button>
      </div>

      {/* Sidebar container - bottom drawer on mobile, floating on desktop */}
      <div className={`
        pointer-events-auto md:pointer-events-none fixed inset-x-0 bottom-0 z-[5000] p-4 transition-transform duration-300 ease-out
        md:absolute md:inset-auto md:left-4 md:top-4 md:p-0 md:translate-y-0
        ${mobileSidebarOpen ? 'translate-y-0' : 'translate-y-full md:translate-y-0'}
      `}>
        <aside
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          className="pointer-events-auto flex max-h-[calc(100dvh-4rem)] w-full md:max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl border border-neutral-200/70 bg-white/95 shadow-2xl backdrop-blur-md"
        >
          <Sidebar
            data={effectiveData}
            matches={matches}
            publicKoperasi={publicKoperasi}
            publicKoperasiLoading={publicKoperasiLoading}
            layers={layers}
            heatMode={heatMode}
            addMode={addMode}
            showShipments={showShipments}
            teratasiCount={teratasiCount}
            onToggleLayer={(key) =>
              setLayers((l) => ({ ...l, [key]: !l[key] }))
            }
            onHeatMode={setHeatMode}
            onAddMode={setAddMode}
            onFocus={(target) => {
              setFocus(target);
              setMobileSidebarOpen(false); // Close on selection so they can see map
            }}
            onReset={() => {
              if (window.confirm("Kembalikan data ke contoh awal?")) {
                setData(resetData());
              }
            }}
            onToggleShipments={() => {
              setShowShipments(!showShipments);
              if (!showShipments) setMobileSidebarOpen(false); // Close sidebar on mobile
            }}
            onClose={() => setMobileSidebarOpen(false)}
          />
        </aside>
      </div>

      {/* ShipmentPanel container - bottom drawer on mobile, floating on desktop.
          Saat ditutup (✕ / toggle gerigi sidebar): mobile meluncur ke bawah,
          desktop memudar; `invisible` memblokir klik saat tersembunyi. */}
      <div className={`
        pointer-events-auto md:pointer-events-none fixed inset-x-0 bottom-0 z-[5000] p-4 transition-all duration-300 ease-out
        md:absolute md:inset-auto md:right-4 md:top-4 md:p-0 md:w-[350px]
        ${showShipments
          ? 'translate-y-0 md:translate-y-0 opacity-100'
          : 'translate-y-full md:translate-y-2 md:opacity-0 invisible'}
      `}>
        <aside 
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          className="pointer-events-auto flex max-h-[calc(100dvh-4rem)] w-full md:max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl border border-neutral-200/70 bg-white/95 shadow-2xl backdrop-blur-md"
        >
          <div className="bg-gradient-to-r from-orange-600 to-amber-600 px-5 py-4 text-white flex items-center justify-between border-b border-orange-100/10 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-lg shadow-inner">
                🚚
              </span>
              <div>
                <h1 className="text-[15px] font-extrabold leading-tight tracking-wide">
                  Logistik &amp; Pengiriman
                </h1>
                <p className="text-[11px] text-orange-100/90 font-medium">
                  Hubungkan supply &amp; demand antar koperasi
                </p>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowShipments(false);
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-orange-100 hover:bg-white/10 hover:text-white transition cursor-pointer border-0 bg-transparent text-base"
              title="Tutup"
            >
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <ShipmentPanel
              shipments={viewData.shipments}
              koperasiOptions={koperasiOptions}
              feedback={viewData.feedback}
              onCreate={handleCreateShipment}
              onRemove={handleRemoveShipment}
              onFocus={(target) => {
                setFocus(target);
                setShowShipments(false); // Close panel on mobile selection
              }}
              defaultFromId={shippingDefaultFromId}
            />
          </div>
        </aside>
      </div>

      {/* Legend */}
      <div className="pointer-events-none absolute bottom-8 right-16 z-[1000] hidden rounded-xl border border-neutral-200/70 bg-white/95 px-3 py-2.5 text-[11px] text-neutral-700 shadow-lg backdrop-blur md:block">
        <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
          Legenda
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-emerald-600 bg-white text-[8px]">
              🏪
            </span>
            Koperasi (✓ terverifikasi)
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#e34948] bg-white text-[8px]">
              🏪
            </span>
            Koperasi defisit (butuh pasokan)
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full border border-white bg-[#e34948] shadow-sm" />
            Demand (kebutuhan warga)
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-full border border-white bg-[#1baf7a] shadow-sm" />
            Supply (pasokan warga)
          </div>
          <div className="flex items-center gap-2">
            <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full border border-white bg-[#0ca30c] text-[8px] font-bold text-white shadow-sm">
              ✓
            </span>
            Demand terpenuhi (pengiriman tiba)
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded-sm bg-[#e34948]/20 ring-1 ring-[#e34948]/50" />
            Zona demand → koperasi terdekat
          </div>
        </div>
      </div>

      {addMode && pendingLocation && (
        <AddModal
          kind={addMode}
          lat={pendingLocation.lat}
          lng={pendingLocation.lng}
          onSubmitKoperasi={handleAddKoperasi}
          onSubmitFeedback={handleAddFeedback}
          onClose={() => setPendingLocation(null)}
        />
      )}

      {/* Toast Messages Overlay */}
      <div className="fixed top-6 right-6 z-[99999] flex flex-col gap-3 w-80 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-emerald-100 bg-white/95 p-4 shadow-xl backdrop-blur-md transition-all duration-300 animate-toast-in"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 text-lg shadow-xs">
              🎉
            </span>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-extrabold text-neutral-900 leading-tight">
                {t.title}
              </h4>
              <p className="text-xs text-neutral-500 mt-1 leading-normal">
                {t.message}
              </p>
            </div>
            <button
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="shrink-0 text-neutral-400 hover:text-neutral-600 transition cursor-pointer text-xs"
            >
              ✕
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
