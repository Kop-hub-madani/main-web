"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  Polygon,
  Circle,
  CircleMarker,
  ZoomControl,
  ScaleControl,
  useMap,
  useMapEvents,
} from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import type {
  AppData,
  EntityKind,
  KoperasiLike,
  UserLocation,
} from "@/lib/types";
import {
  haversineKm,
  parseKoordinat,
  type DemandMatch,
  matchSupplyToKoperasi,
} from "@/lib/geo";
import type { Basemap } from "@/lib/basemaps";
import {
  sdCache,
  type PublicKoperasiMarker,
  type SupplyDemandVerdict,
} from "@/lib/api/koperasi";
import { nameTokens, tokensMatch } from "@/lib/recommend";
import { MAP_CENTER, MAP_ZOOM } from "@/lib/store";
import HeatmapLayer from "./HeatmapLayer";
import ShipmentsLayer from "./ShipmentsLayer";
import type { NewShipment } from "./ShipmentPanel";
import type { FulfilledDemand, DemandFulfillment } from "@/lib/fulfillment";
import {
  koperasiIcon,
  feedbackIcon,
  fulfilledIcon,
  type KopMarkerTone,
} from "./map/icons";
import KoperasiPopup from "./map/KoperasiPopup";
import PublicKoperasiPopup from "./map/PublicKoperasiPopup";
import FeedbackPopup from "./map/FeedbackPopup";

// Berubah setiap modul ini di-hot-reload (dev): memaksa MapContainer
// remount bersih, mencegah react-leaflet menempel ke instance peta lama
// yang sudah dihancurkan Fast Refresh ("appendChild of undefined").
const MAP_MOUNT_KEY = `map-${Date.now()}`;

export type HeatMode = "none" | "demand" | "supply";

export interface LayerToggles {
  koperasi: boolean;
  demand: boolean;
  supply: boolean;
  connections: boolean;
  zones: boolean;
  publicKoperasi: boolean;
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
  publicKoperasi: PublicKoperasiMarker[];
  koperasiOptions: KoperasiLike[];
  sdVerdicts: Record<string, SupplyDemandVerdict>;
  userLocation: UserLocation | null;
  /** Demand yang sudah dipenuhi pengiriman — tampil sebagai marker ✓ hijau. */
  fulfilledDemands: FulfilledDemand[];
  fulfillment: Map<string, DemandFulfillment>;
  onSdVerdict: (ref: string, verdict: SupplyDemandVerdict) => void;
  onSelectPublicKoperasi: (k: PublicKoperasiMarker | null) => void;
  onPickLocation: (lat: number, lng: number) => void;
  onDelete: (kind: EntityKind, id: string) => void;
  onCreateShipment: (s: NewShipment) => void;
  onRemoveShipment: (id: string) => void;
  onOpenShipments?: (fromId?: string) => void;
  isAdmin?: boolean;
}

function verdictTone(verdict: SupplyDemandVerdict | undefined): KopMarkerTone {
  if (verdict === "defisit") return "defisit";
  if (verdict === "mendekati") return "mendekati";
  return "default";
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

/** Sekali saja: zoom-to-fit ke sebaran koperasi resmi begitu data selesai dimuat. */
function FitToPublicKoperasi({
  points,
}: {
  points: PublicKoperasiMarker[];
}) {
  const map = useMap();
  const didFit = useRef(false);
  useEffect(() => {
    if (didFit.current || points.length === 0) return;
    didFit.current = true;
    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
  }, [points, map]);
  return null;
}

export default function MapView({
  data,
  matches,
  layers,
  heatMode,
  addMode,
  focus,
  baseMap,
  publicKoperasi,
  koperasiOptions,
  sdVerdicts,
  userLocation,
  fulfilledDemands,
  fulfillment,
  onSdVerdict,
  onSelectPublicKoperasi,
  onPickLocation,
  onDelete,
  onCreateShipment,
  onRemoveShipment,
  onOpenShipments,
  isAdmin = false,
}: MapViewProps) {
  function checkHasSupplier(item: string): boolean {
    const fTokens = nameTokens(item);
    if (fTokens.length === 0) return false;

    // Check local cooperatives
    const hasLocal = (data.koperasi || []).some((k) =>
      k.products.some((pName) => {
        const pTokens = nameTokens(pName);
        return fTokens.some((t1) => pTokens.some((t2) => tokensMatch(t1, t2)));
      })
    );
    if (hasLocal) return true;

    // Check public cooperatives (via sdCache)
    const hasPublic = Array.from(sdCache.values()).some((sd) =>
      sd.top_surplus.some((p) => {
        if (p.status !== "surplus" || p.surplus <= 0) return false;
        const pTokens = nameTokens(p.nama_produk);
        return fTokens.some((t1) => pTokens.some((t2) => tokensMatch(t1, t2)));
      })
    );
    return hasPublic;
  }

  function getDemandColor(item: string, isPartial: boolean): string {
    if (isPartial) {
      return "#f97316"; // Orange
    }
    if (checkHasSupplier(item)) {
      return "#3b82f6"; // Blue
    }
    return "#e34948"; // Red
  }
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const supplyMatches = useMemo(
    () =>
      data
        ? matchSupplyToKoperasi(data.feedback, koperasiOptions)
        : [],
    [data, koperasiOptions]
  );

  const potentialRoutes = useMemo(() => {
    const routes: {
      key: string;
      fromLat: number;
      fromLng: number;
      toLat: number;
      toLng: number;
      distanceKm: number;
      item: string;
    }[] = [];
    if (!data || matches.length === 0) return routes;

    for (const m of matches) {
      const demand = m.demand;
      const destKop = m.koperasi; // Destination cooperative of the demand
      const fTokens = nameTokens(demand.item);
      if (fTokens.length === 0) continue;

      const candidates: {
        key: string;
        fromLat: number;
        fromLng: number;
        toLat: number;
        toLng: number;
        distanceKm: number;
        item: string;
      }[] = [];

      // 1. Check local cooperatives
      for (const k of data.koperasi || []) {
        if (k.id === destKop.id) continue; // Exclude self
        const matchesLocal = k.products.some((pName) => {
          const pTokens = nameTokens(pName);
          return fTokens.some((t1) => pTokens.some((t2) => tokensMatch(t1, t2)));
        });
        if (matchesLocal) {
          const dist = haversineKm(k.lat, k.lng, destKop.lat, destKop.lng);
          candidates.push({
            key: `route-local-${k.id}-${destKop.id}-${demand.id}`,
            fromLat: k.lat,
            fromLng: k.lng,
            toLat: destKop.lat,
            toLng: destKop.lng,
            distanceKm: dist,
            item: demand.item,
          });
        }
      }

      // 2. Check public cooperatives in sdCache
      for (const sd of sdCache.values()) {
        if (sd.koperasi.koperasi_ref === destKop.id) continue; // Exclude self
        const hasPublic = sd.top_surplus.some((p) => {
          if (p.status !== "surplus" || p.surplus <= 0) return false;
          const pTokens = nameTokens(p.nama_produk);
          return fTokens.some((t1) => pTokens.some((t2) => tokensMatch(t1, t2)));
        });
        if (hasPublic) {
          const marker = publicKoperasi.find((pk) => pk.ref === sd.koperasi.koperasi_ref);
          if (marker) {
            const dist = haversineKm(marker.lat, marker.lng, destKop.lat, destKop.lng);
            candidates.push({
              key: `route-public-${sd.koperasi.koperasi_ref}-${destKop.id}-${demand.id}`,
              fromLat: marker.lat,
              fromLng: marker.lng,
              toLat: destKop.lat,
              toLng: destKop.lng,
              distanceKm: dist,
              item: demand.item,
            });
          }
        }
      }

      // Sort candidates by distance (ascending) and take the closest 2
      candidates.sort((a, b) => a.distanceKm - b.distanceKm);
      routes.push(...candidates.slice(0, 2));
    }

    // Deduplicate routes to prevent drawing multiple lines between same cooperatives for same items
    const seen = new Set<string>();
    return routes.filter((r) => {
      const routeKey = `${r.fromLat.toFixed(4)},${r.fromLng.toFixed(4)}->${r.toLat.toFixed(4)},${r.toLng.toFixed(4)}`;
      if (seen.has(routeKey)) return false;
      seen.add(routeKey);
      return true;
    });
  }, [data, matches, publicKoperasi]);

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
      key={MAP_MOUNT_KEY}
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
      <FitToPublicKoperasi points={publicKoperasi} />

      {/* Zona demand: latar merah di area antara demand dan koperasi terdekat */}
      {layers.zones &&
        matches.map((m) => {
          const radius = 220 + 380 * (m.demand.qty / maxDemandQty);
          const info = fulfillment.get(m.demand.id);
          const isPartial = info && info.deliveredQty > 0 && !info.fulfilled;
          const color = getDemandColor(m.demand.item, !!isPartial);
          const isBlue = color === "#3b82f6";
          const fillOpacity = isPartial ? 0.08 : (isBlue ? 0.10 : 0.14);
          const strokeOpacity = isPartial ? 0.45 : (isBlue ? 0.50 : 0.55);
          return (
            <Fragment key={`zone-${m.demand.id}`}>
              <Polygon
                positions={capsulePolygon(
                  [m.demand.lat, m.demand.lng],
                  [m.koperasi.lat, m.koperasi.lng],
                  Math.min(radius * 0.75, 260)
                )}
                pathOptions={{
                  color: color,
                  weight: 0,
                  fillColor: color,
                  fillOpacity: fillOpacity,
                }}
              />
              <Circle
                center={[m.demand.lat, m.demand.lng]}
                radius={radius}
                pathOptions={{
                  color: color,
                  weight: 1.5,
                  opacity: strokeOpacity,
                  dashArray: "4 6",
                  fillColor: color,
                  fillOpacity: isPartial ? 0.12 : (isBlue ? 0.16 : 0.22),
                }}
              />
              <Circle
                center={[m.koperasi.lat, m.koperasi.lng]}
                radius={170}
                pathOptions={{
                  color: color,
                  weight: 0,
                  fillColor: color,
                  fillOpacity: isPartial ? 0.06 : (isBlue ? 0.08 : 0.12),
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
        matches.map((m) => {
          const info = fulfillment.get(m.demand.id);
          const isPartial = info && info.deliveredQty > 0 && !info.fulfilled;
          const lineColor = getDemandColor(m.demand.item, !!isPartial);
          return (
            <Polyline
              key={`line-${m.demand.id}`}
              positions={[
                [m.demand.lat, m.demand.lng],
                [m.koperasi.lat, m.koperasi.lng],
              ]}
              pathOptions={{
                color: lineColor,
                weight: 2,
                dashArray: "6 6",
                opacity: 0.8,
              }}
            />
          );
        })}

      {layers.connections &&
        supplyMatches.map((m) => (
          <Polyline
            key={`supply-line-${m.supply.id}`}
            positions={[
              [m.supply.lat, m.supply.lng],
              [m.koperasi.lat, m.koperasi.lng],
            ]}
            pathOptions={{
              color: "#10b981",
              weight: 2,
              dashArray: "6 6",
              opacity: 0.8,
            }}
          />
        ))}

      {layers.connections &&
        potentialRoutes.map((r) => (
          <Polyline
            key={r.key}
            positions={[
              [r.fromLat, r.fromLng],
              [r.toLat, r.toLng],
            ]}
            pathOptions={{
              color: "#3b82f6",
              weight: 3,
              dashArray: "12 12",
              opacity: 0.85,
            }}
          />
        ))}

      {/* Pengiriman antar koperasi (truk bergerak) */}
      <ShipmentsLayer
        shipments={data.shipments}
        koperasi={koperasiOptions}
        onRemove={onRemoveShipment}
      />

      {layers.koperasi &&
        data.koperasi.map((k) => (
          <Marker
            key={k.id}
            position={[k.lat, k.lng]}
            icon={koperasiIcon(k.verified)}
          >
            <Popup maxWidth={380} minWidth={360}>
              <KoperasiPopup
                k={k}
                onDelete={() => onDelete("koperasi", k.id)}
                onOpenShipments={onOpenShipments}
              />
            </Popup>
          </Marker>
        ))}

      {/* Zona merah koperasi yang pasokannya defisit / mendekati defisit */}
      {layers.zones &&
        publicKoperasi
          .filter((k) => {
            const v = sdVerdicts[k.ref];
            return v === "defisit" || v === "mendekati";
          })
          .map((k) => {
            const deficit = sdVerdicts[k.ref] === "defisit";
            return (
              <Circle
                key={`sd-zone-${k.ref}`}
                center={[k.lat, k.lng]}
                radius={deficit ? 500 : 350}
                pathOptions={{
                  color: deficit ? "#e34948" : "#d97706",
                  weight: 1.5,
                  opacity: deficit ? 0.7 : 0.5,
                  dashArray: "4 6",
                  fillColor: deficit ? "#e34948" : "#d97706",
                  fillOpacity: deficit ? 0.18 : 0.1,
                }}
              />
            );
          })}

      {layers.publicKoperasi && (
        <MarkerClusterGroup chunkedLoading maxClusterRadius={60}>
          {publicKoperasi.map((k) => (
            <Marker
              key={k.ref}
              position={[k.lat, k.lng]}
              icon={koperasiIcon(
                k.status === "Approved",
                verdictTone(sdVerdicts[k.ref])
              )}
              eventHandlers={{
                click: () => {
                  if (isMobile) onSelectPublicKoperasi(k);
                },
                popupopen: () => {
                  if (!isMobile) onSelectPublicKoperasi(k);
                },
                popupclose: () => {
                  onSelectPublicKoperasi(null);
                },
              }}
            >
              {!isMobile && (
                <Popup maxWidth={380} minWidth={360}>
                  <PublicKoperasiPopup
                    k={k}
                    allKoperasi={publicKoperasi}
                    allFeedback={data.feedback}
                    onVerdict={onSdVerdict}
                    onCreateShipment={onCreateShipment}
                    onOpenShipments={onOpenShipments}
                  />
                </Popup>
              )}
            </Marker>
          ))}
        </MarkerClusterGroup>
      )}

      {/* Posisi pengguna dari GPS: titik biru + lingkaran akurasi */}
      {userLocation && (
        <>
          <Circle
            center={[userLocation.lat, userLocation.lng]}
            radius={Math.max(userLocation.accuracy, 20)}
            pathOptions={{
              color: "#2a78d6",
              weight: 1,
              opacity: 0.4,
              fillColor: "#2a78d6",
              fillOpacity: 0.12,
            }}
          />
          <CircleMarker
            center={[userLocation.lat, userLocation.lng]}
            radius={8}
            pathOptions={{
              color: "#ffffff",
              weight: 3,
              fillColor: "#2a78d6",
              fillOpacity: 1,
            }}
          >
            <Popup>
              <div className="text-sm">
                <div className="font-semibold">📍 Lokasi kamu</div>
                <div className="text-xs text-neutral-500">
                  Akurasi ±{Math.round(userLocation.accuracy)} m
                  {userLocation.speed !== null &&
                    userLocation.speed > 0 &&
                    ` · ${(userLocation.speed * 3.6).toFixed(0)} km/j`}
                </div>
              </div>
            </Popup>
          </CircleMarker>
        </>
      )}

      {data.feedback
        .filter((f) =>
          f.kind === "demand" ? layers.demand : layers.supply
        )
        .map((f) => {
          const info = fulfillment.get(f.id);
          const isPartial = info && info.deliveredQty > 0 && !info.fulfilled;
          const customColor = f.kind === "demand" ? getDemandColor(f.item, !!isPartial) : undefined;
          return (
            <Marker
              key={f.id}
              position={[f.lat, f.lng]}
              icon={feedbackIcon(f.kind, customColor)}
            >
              <Popup maxWidth={380} minWidth={360}>
                <FeedbackPopup
                  f={f}
                  match={matchByDemandId.get(f.id)}
                  fulfillmentInfo={info}
                  allKoperasi={publicKoperasi}
                  onCreateShipment={onCreateShipment}
                  isAdmin={isAdmin}
                  onDelete={() => onDelete(f.kind, f.id)}
                />
              </Popup>
            </Marker>
          );
        })}

      {/* Demand yang sudah terpenuhi pengiriman: bukan demand lagi (✓ hijau) */}
      {layers.demand &&
        fulfilledDemands.map(({ point, info, fromNames }) => (
          <Marker
            key={`fulfilled-${point.id}`}
            position={[point.lat, point.lng]}
            icon={fulfilledIcon()}
          >
            <Popup>
              <div className="min-w-52 text-[13px] leading-snug">
                <div className="text-sm font-semibold">
                  ✅ Demand terpenuhi
                </div>
                <div className="mt-1">
                  <span className="font-medium">{point.item}</span> —{" "}
                  {point.qty} {point.unit}
                </div>
                <div className="mt-1.5 rounded bg-emerald-50 px-2 py-1 text-[12px] text-emerald-800">
                  📦 Dipenuhi pengiriman dari <b>{fromNames.join(", ")}</b>
                  {info.deliveredQty > 0 && Number.isFinite(info.deliveredQty) && (
                    <>
                      {" "}
                      ({Math.round(info.deliveredQty * 100) / 100} {point.unit})
                    </>
                  )}
                </div>
                <button
                  onClick={() => onDelete(point.kind, point.id)}
                  className="mt-2 rounded border border-red-200 px-2 py-0.5 text-[11px] text-red-600 hover:bg-red-50"
                >
                  Hapus
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  );
}
