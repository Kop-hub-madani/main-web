"use client";

import { Fragment, useEffect, useMemo, useRef } from "react";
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
import MarkerClusterGroup from "react-leaflet-cluster";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import type { AppData, EntityKind, KoperasiLike } from "@/lib/types";
import type { DemandMatch } from "@/lib/geo";
import type { Basemap } from "@/lib/basemaps";
import type {
  PublicKoperasiMarker,
  SupplyDemandVerdict,
} from "@/lib/api/koperasi";
import { MAP_CENTER, MAP_ZOOM } from "@/lib/store";
import HeatmapLayer from "./HeatmapLayer";
import ShipmentsLayer from "./ShipmentsLayer";
import type { NewShipment } from "./ShipmentPanel";
import { koperasiIcon, feedbackIcon, type KopMarkerTone } from "./map/icons";
import KoperasiPopup from "./map/KoperasiPopup";
import PublicKoperasiPopup from "./map/PublicKoperasiPopup";
import FeedbackPopup from "./map/FeedbackPopup";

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
  onSdVerdict: (ref: string, verdict: SupplyDemandVerdict) => void;
  onPickLocation: (lat: number, lng: number) => void;
  onDelete: (kind: EntityKind, id: string) => void;
  onCreateShipment: (s: NewShipment) => void;
  onRemoveShipment: (id: string) => void;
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
  onSdVerdict,
  onPickLocation,
  onDelete,
  onCreateShipment,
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
      <FitToPublicKoperasi points={publicKoperasi} />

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
            <Popup>
              <KoperasiPopup k={k} onDelete={() => onDelete("koperasi", k.id)} />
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
            >
              <Popup>
                <PublicKoperasiPopup
                  k={k}
                  allKoperasi={publicKoperasi}
                  onVerdict={onSdVerdict}
                  onCreateShipment={onCreateShipment}
                />
              </Popup>
            </Marker>
          ))}
        </MarkerClusterGroup>
      )}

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
