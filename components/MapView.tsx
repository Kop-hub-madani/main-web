"use client";

import { Fragment, useEffect, useMemo } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Polygon,
  Circle,
  ZoomControl,
  ScaleControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { AppData, EntityKind, FeedbackPoint, Koperasi } from "@/lib/types";
import type { DemandMatch } from "@/lib/geo";
import type { Basemap } from "@/lib/basemaps";
import { MAP_CENTER, MAP_ZOOM } from "@/lib/store";
import HeatmapLayer from "./HeatmapLayer";
import ShipmentsLayer from "./ShipmentsLayer";

export type HeatMode = "none" | "demand" | "supply";

export interface LayerToggles {
  koperasi: boolean;
  demand: boolean;
  supply: boolean;
  connections: boolean;
  zones: boolean;
}

export interface FocusTarget {
  id: string;
  lat: number;
  lng: number;
}

interface MapViewProps {
  data: AppData;
  matches: DemandMatch[];
  layers: LayerToggles;
  heatMode: HeatMode;
  addMode: EntityKind | null;
  focus: FocusTarget | null;
  baseMap: Basemap;
  onPickLocation: (lat: number, lng: number) => void;
  onDelete: (kind: EntityKind, id: string) => void;
  onRemoveShipment: (id: string) => void;
}

const DEMAND_COLOR = "#e34948";
const SUPPLY_COLOR = "#1baf7a";

const DEMAND_GRADIENT: Record<number, string> = {
  0.2: "#fdd9d9",
  0.4: "#f79a99",
  0.6: "#ee6b6a",
  0.8: "#e34948",
  1.0: "#b02a2a",
};

const SUPPLY_GRADIENT: Record<number, string> = {
  0.2: "#d2f3e5",
  0.4: "#8bdfbd",
  0.6: "#45c795",
  0.8: "#1baf7a",
  1.0: "#0d7a53",
};

const M_PER_DEG_LAT = 111320;

/**
 * Poligon "kapsul" selebar 2×halfWidthM meter di sepanjang garis A→B,
 * dipakai sebagai latar zona demand antara titik demand dan koperasi.
 */
function capsulePolygon(
  a: [number, number],
  b: [number, number],
  halfWidthM: number
): [number, number][] {
  const midLat = ((a[0] + b[0]) / 2) * (Math.PI / 180);
  const mPerDegLng = M_PER_DEG_LAT * Math.cos(midLat);
  const dx = (b[1] - a[1]) * mPerDegLng;
  const dy = (b[0] - a[0]) * M_PER_DEG_LAT;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const offset = (p: [number, number], s: number): [number, number] => [
    p[0] + (ny * s * halfWidthM) / M_PER_DEG_LAT,
    p[1] + (nx * s * halfWidthM) / mPerDegLng,
  ];
  return [offset(a, 1), offset(b, 1), offset(b, -1), offset(a, -1)];
}

function koperasiIcon(verified: boolean) {
  return L.divIcon({
    className: "",
    html: `<div class="kop-marker${verified ? " kop-verified" : ""}">🏪${
      verified ? '<span class="kop-badge">✓</span>' : ""
    }</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20],
  });
}

function feedbackIcon(kind: "demand" | "supply") {
  const color = kind === "demand" ? DEMAND_COLOR : SUPPLY_COLOR;
  const letter = kind === "demand" ? "D" : "S";
  return L.divIcon({
    className: "",
    html: `<div class="fb-marker" style="background:${color}">${letter}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  });
}

function ClickCatcher({
  active,
  onPick,
}: {
  active: boolean;
  onPick: (lat: number, lng: number) => void;
}) {
  const map = useMapEvents({
    click(e) {
      if (active) onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  useEffect(() => {
    const el = map.getContainer();
    el.style.cursor = active ? "crosshair" : "";
    return () => {
      el.style.cursor = "";
    };
  }, [active, map]);
  return null;
}

function FlyToFocus({ focus }: { focus: FocusTarget | null }) {
  const map = useMap();
  useEffect(() => {
    if (focus) map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), 15));
  }, [focus, map]);
  return null;
}

function KoperasiPopup({
  k,
  onDelete,
}: {
  k: Koperasi;
  onDelete: () => void;
}) {
  return (
    <div className="min-w-52 text-[13px] leading-snug">
      <div className="flex items-center gap-1.5 font-semibold text-sm">
        <span>{k.name}</span>
        {k.verified ? (
          <span className="rounded-full bg-emerald-100 px-1.5 py-px text-[11px] font-medium text-emerald-700">
            ✓ Terverifikasi
          </span>
        ) : (
          <span className="rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-medium text-amber-700">
            Belum verifikasi
          </span>
        )}
      </div>
      <div className="mt-1 text-neutral-600">Kategori: {k.category}</div>
      {k.products.length > 0 && (
        <div className="mt-1">
          <div className="font-medium">Produk desa:</div>
          <ul className="ml-4 list-disc">
            {k.products.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {k.phone && <div className="mt-1 text-neutral-600">📞 {k.phone}</div>}
      {k.notes && <div className="mt-1 italic text-neutral-500">{k.notes}</div>}
      <button
        onClick={onDelete}
        className="mt-2 rounded border border-red-200 px-2 py-0.5 text-[11px] text-red-600 hover:bg-red-50"
      >
        Hapus
      </button>
    </div>
  );
}

function FeedbackPopup({
  f,
  match,
  onDelete,
}: {
  f: FeedbackPoint;
  match?: DemandMatch;
  onDelete: () => void;
}) {
  const isDemand = f.kind === "demand";
  return (
    <div className="min-w-52 text-[13px] leading-snug">
      <div className="font-semibold text-sm">
        {isDemand ? "🔴 Demand (kebutuhan)" : "🟢 Supply (pasokan)"}
      </div>
      <div
        className={`mt-0.5 inline-block rounded-full px-1.5 py-px text-[11px] font-medium ${
          f.status === "approved"
            ? "bg-emerald-100 text-emerald-700"
            : "bg-amber-100 text-amber-700"
        }`}
      >
        {f.status === "approved"
          ? "✓ Terverifikasi admin"
          : "⏳ Menunggu verifikasi admin"}
      </div>
      <div className="mt-1">
        <span className="font-medium">{f.item}</span> — {f.qty} {f.unit}
      </div>
      <div className="text-neutral-600">Kategori: {f.category}</div>
      {f.contributor && (
        <div className="text-neutral-600">Oleh: {f.contributor}</div>
      )}
      {f.notes && <div className="mt-1 italic text-neutral-500">{f.notes}</div>}
      {isDemand && match && (
        <div className="mt-1.5 rounded bg-blue-50 px-2 py-1 text-[12px] text-blue-800">
          🏪 Koperasi terdekat: <b>{match.koperasi.name}</b> (
          {match.distanceKm.toFixed(2)} km)
        </div>
      )}
      <button
        onClick={onDelete}
        className="mt-2 rounded border border-red-200 px-2 py-0.5 text-[11px] text-red-600 hover:bg-red-50"
      >
        Hapus
      </button>
    </div>
  );
}

export default function MapView({
  data,
  matches,
  layers,
  heatMode,
  addMode,
  focus,
  baseMap,
  onPickLocation,
  onDelete,
  onRemoveShipment,
}: MapViewProps) {
  const matchByDemandId = useMemo(() => {
    const m = new Map<string, DemandMatch>();
    for (const match of matches) m.set(match.demand.id, match);
    return m;
  }, [matches]);

  const maxDemandQty = useMemo(
    () => Math.max(1, ...matches.map((m) => m.demand.qty)),
    [matches]
  );

  const heatPoints = useMemo(() => {
    if (heatMode === "none") return [];
    const points = data.feedback.filter((f) => f.kind === heatMode);
    const maxQty = Math.max(1, ...points.map((p) => p.qty));
    return points.map((p) => ({
      lat: p.lat,
      lng: p.lng,
      weight: Math.max(0.25, p.qty / maxQty),
    }));
  }, [data.feedback, heatMode]);

  return (
    <MapContainer
      center={MAP_CENTER}
      zoom={MAP_ZOOM}
      className="h-full w-full"
      zoomControl={false}
    >
      <TileLayer
        key={baseMap.id}
        attribution={baseMap.attribution}
        url={baseMap.url}
        maxZoom={baseMap.maxZoom ?? 19}
      />

      <ZoomControl position="bottomright" />
      <ScaleControl position="bottomleft" />
      <ClickCatcher active={addMode !== null} onPick={onPickLocation} />
      <FlyToFocus focus={focus} />

      {/* Zona demand: latar merah di area antara demand dan koperasi terdekat */}
      {layers.zones &&
        matches.map((m) => {
          const radius = 220 + 380 * (m.demand.qty / maxDemandQty);
          return (
            <Fragment key={`zone-${m.demand.id}`}>
              <Polygon
                positions={capsulePolygon(
                  [m.demand.lat, m.demand.lng],
                  [m.koperasi.lat, m.koperasi.lng],
                  Math.min(radius * 0.75, 260)
                )}
                pathOptions={{
                  color: "#e34948",
                  weight: 0,
                  fillColor: "#e34948",
                  fillOpacity: 0.14,
                }}
              />
              <Circle
                center={[m.demand.lat, m.demand.lng]}
                radius={radius}
                pathOptions={{
                  color: "#e34948",
                  weight: 1.5,
                  opacity: 0.55,
                  dashArray: "4 6",
                  fillColor: "#e34948",
                  fillOpacity: 0.22,
                }}
              />
              <Circle
                center={[m.koperasi.lat, m.koperasi.lng]}
                radius={170}
                pathOptions={{
                  color: "#e34948",
                  weight: 0,
                  fillColor: "#e34948",
                  fillOpacity: 0.12,
                }}
              />
            </Fragment>
          );
        })}

      {heatMode !== "none" && (
        <HeatmapLayer
          points={heatPoints}
          gradient={heatMode === "demand" ? DEMAND_GRADIENT : SUPPLY_GRADIENT}
        />
      )}

      {layers.connections &&
        matches.map((m) => (
          <Polyline
            key={`line-${m.demand.id}`}
            positions={[
              [m.demand.lat, m.demand.lng],
              [m.koperasi.lat, m.koperasi.lng],
            ]}
            pathOptions={{
              color: "#2a78d6",
              weight: 2,
              dashArray: "6 6",
              opacity: 0.8,
            }}
          />
        ))}

      {/* Pengiriman antar koperasi (truk bergerak) */}
      <ShipmentsLayer
        shipments={data.shipments}
        koperasi={data.koperasi}
        onRemove={onRemoveShipment}
      />

      {layers.koperasi &&
        data.koperasi.map((k) => (
          <Marker
            key={k.id}
            position={[k.lat, k.lng]}
            icon={koperasiIcon(k.verified)}
          >
            <Popup>
              <KoperasiPopup k={k} onDelete={() => onDelete("koperasi", k.id)} />
            </Popup>
          </Marker>
        ))}

      {data.feedback
        .filter((f) =>
          f.kind === "demand" ? layers.demand : layers.supply
        )
        .map((f) => (
          <Marker
            key={f.id}
            position={[f.lat, f.lng]}
            icon={feedbackIcon(f.kind)}
          >
            <Popup>
              <FeedbackPopup
                f={f}
                match={matchByDemandId.get(f.id)}
                onDelete={() => onDelete(f.kind, f.id)}
              />
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  );
}
