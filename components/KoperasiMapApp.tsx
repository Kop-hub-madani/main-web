"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type {
  AppData,
  EntityKind,
  FeedbackPoint,
  Koperasi,
  KoperasiLike,
} from "@/lib/types";
import { loadData, saveData, resetData, newId } from "@/lib/store";
import type { NewShipment } from "./ShipmentPanel";
import { matchDemandToKoperasi } from "@/lib/geo";
import { BASEMAPS, type Basemap } from "@/lib/basemaps";
import { fetchRoute } from "@/lib/route";
import {
  listAllPublicKoperasi,
  toPublicKoperasiMarkers,
  type PublicKoperasiMarker,
  type SupplyDemandVerdict,
} from "@/lib/api/koperasi";
import type { HeatMode, LayerToggles, FocusTarget } from "./MapView";
import Sidebar from "./Sidebar";
import AddModal from "./AddModal";
import SearchBar from "./SearchBar";
import BasemapControl from "./BasemapControl";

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
        if (!cancelled) setPublicKoperasi(toPublicKoperasiMarkers(items));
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
    const remote: KoperasiLike[] = publicKoperasi.map((k) => ({
      id: k.ref,
      name: k.name,
      lat: k.lat,
      lng: k.lng,
    }));
    return [...local, ...remote];
  }, [data?.koperasi, publicKoperasi]);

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

  const matches = useMemo(
    () =>
      viewData ? matchDemandToKoperasi(viewData.feedback, koperasiOptions) : [],
    [viewData, koperasiOptions]
  );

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
    if (!data) return;
    update({
      ...data,
      shipments: data.shipments.filter((s) => s.id !== id),
    });
  }

  function handleDelete(kind: EntityKind, id: string) {
    if (!data) return;
    if (kind === "koperasi") {
      update({ ...data, koperasi: data.koperasi.filter((k) => k.id !== id) });
    } else {
      update({ ...data, feedback: data.feedback.filter((f) => f.id !== id) });
    }
  }

  if (!data || !viewData) {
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
          data={viewData}
          matches={matches}
          layers={layers}
          heatMode={heatMode}
          addMode={addMode}
          focus={focus}
          baseMap={baseMap}
          publicKoperasi={publicKoperasi}
          koperasiOptions={koperasiOptions}
          sdVerdicts={sdVerdicts}
          onSdVerdict={(ref, verdict) =>
            setSdVerdicts((prev) =>
              prev[ref] === verdict ? prev : { ...prev, [ref]: verdict }
            )
          }
          onPickLocation={(lat, lng) => setPendingLocation({ lat, lng })}
          onDelete={handleDelete}
          onCreateShipment={handleCreateShipment}
          onRemoveShipment={handleRemoveShipment}
        />
      </div>

      {/* Pilihan tipe peta */}
      <div className="pointer-events-none absolute right-4 top-4 z-[1000]">
        <BasemapControl active={baseMap} onChange={setBaseMap} />
      </div>

      {/* Search bar bawah */}
      <div className="pointer-events-none absolute bottom-6 left-1/2 z-[1000] -translate-x-1/2">
        <SearchBar
          data={viewData}
          publicKoperasi={publicKoperasi}
          onFocus={setFocus}
        />
      </div>

      <div className="pointer-events-none absolute left-4 top-4 z-[1000]">
        <Sidebar
          data={viewData}
          matches={matches}
          publicKoperasi={publicKoperasi}
          publicKoperasiLoading={publicKoperasiLoading}
          koperasiOptions={koperasiOptions}
          layers={layers}
          heatMode={heatMode}
          addMode={addMode}
          onToggleLayer={(key) =>
            setLayers((l) => ({ ...l, [key]: !l[key] }))
          }
          onHeatMode={setHeatMode}
          onAddMode={setAddMode}
          onFocus={setFocus}
          onCreateShipment={handleCreateShipment}
          onRemoveShipment={handleRemoveShipment}
          onReset={() => {
            if (window.confirm("Kembalikan data ke contoh awal?")) {
              setData(resetData());
            }
          }}
        />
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
    </div>
  );
}
