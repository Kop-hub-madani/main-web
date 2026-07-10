"use client";

import { Fragment, useEffect, useState } from "react";
import { Marker, Polyline, Popup } from "react-leaflet";
import L from "leaflet";
import type { KoperasiLike, Shipment } from "@/lib/types";
import { resolveShipments, formatRemaining } from "@/lib/shipments";

const ROUTE_COLOR = "#eb6834";

function truckIcon(arrived: boolean) {
  return L.divIcon({
    className: "",
    html: `<div class="ship-marker${arrived ? " ship-arrived" : ""}">${
      arrived ? "📦" : "🚚"
    }</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -17],
  });
}

interface ShipmentsLayerProps {
  shipments: Shipment[];
  koperasi: KoperasiLike[];
  onRemove: (id: string) => void;
}

export default function ShipmentsLayer({
  shipments,
  koperasi,
  onRemove,
}: ShipmentsLayerProps) {
  const [now, setNow] = useState(() => Date.now());

  const hasMoving = shipments.some(
    (s) => Date.now() < s.departAt + s.durationMs
  );

  useEffect(() => {
    if (!hasMoving) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [hasMoving]);

  const views = resolveShipments(shipments, koperasi, now);

  return (
    <>
      {views.map((v) => (
        <Fragment key={v.shipment.id}>
          {/* Rute penuh mengikuti jalan (putus-putus) */}
          <Polyline
            positions={v.routeCoords}
            pathOptions={{
              color: ROUTE_COLOR,
              weight: 2.5,
              opacity: 0.45,
              dashArray: "8 8",
            }}
          />
          {/* Bagian yang sudah ditempuh (solid) */}
          {v.t > 0 && v.traveled.length >= 2 && (
            <Polyline
              positions={v.traveled}
              pathOptions={{ color: ROUTE_COLOR, weight: 4, opacity: 0.9 }}
            />
          )}
          <Marker position={v.pos} icon={truckIcon(v.arrived)}>
            <Popup>
              <div className="min-w-52 text-[13px] leading-snug">
                <div className="font-semibold text-sm">
                  {v.arrived ? "📦 Pengiriman tiba" : "🚚 Sedang dikirim"}
                </div>
                <div className="mt-1 font-medium">{v.shipment.item}</div>
                <div className="mt-0.5 text-neutral-600">
                  🏪 {v.from.name} → 🏪 {v.to.name}
                </div>
                <div className="text-neutral-600">
                  Jarak: {v.distanceKm.toFixed(2)} km
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-neutral-200">
                  <div
                    className="h-2 rounded-full bg-[#eb6834]"
                    style={{ width: `${Math.round(v.t * 100)}%` }}
                  />
                </div>
                <div className="mt-1 text-[12px] text-neutral-500">
                  {v.arrived
                    ? "Tiba di tujuan 🎉"
                    : `${Math.round(v.t * 100)}% · sisa ${formatRemaining(
                        v.remainingMs
                      )}`}
                </div>
                {v.arrived && (
                  <div
                    className={`mt-1 inline-block rounded-full px-2 py-px text-[11px] font-medium ${
                      v.shipment.receivedConfirmed
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {v.shipment.receivedConfirmed
                      ? "✓ Diterima (verifikasi admin)"
                      : "⏳ Menunggu konfirmasi admin"}
                  </div>
                )}
                <button
                  onClick={() => onRemove(v.shipment.id)}
                  className="mt-2 rounded border border-red-200 px-2 py-0.5 text-[11px] text-red-600 hover:bg-red-50"
                >
                  {v.arrived ? "Selesai (hapus)" : "Batalkan"}
                </button>
              </div>
            </Popup>
          </Marker>
        </Fragment>
      ))}
    </>
  );
}
