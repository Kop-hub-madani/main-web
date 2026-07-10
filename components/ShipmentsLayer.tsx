"use client";

import { Fragment, useEffect, useState } from "react";
import { Marker, Polyline, Popup } from "react-leaflet";
import L from "leaflet";
import type { KoperasiLike, Shipment } from "@/lib/types";
import { resolveShipments, formatRemaining } from "@/lib/shipments";

const ROUTE_COLOR = "#eb6834";

function truckIcon(arrived: boolean, isWater: boolean) {
  return L.divIcon({
    className: "",
    html: `<div class="ship-marker${arrived ? " ship-arrived" : ""}">${
      arrived ? "📦" : isWater ? "🚢" : "🚚"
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
      {views.map((v) => {
        const isWaterRoute = v.from.lat > -6.08 || v.to.lat > -6.08;
        const currentIsWater = isWaterRoute && v.pos[0] > -6.08;
        return (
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
            <Marker position={v.pos} icon={truckIcon(v.arrived, currentIsWater)}>
              <Popup>
                <div className="min-w-52 text-[13px] leading-snug">
                  <div className="font-semibold text-sm">
                    {v.arrived
                      ? "📦 Pengiriman tiba"
                      : currentIsWater
                      ? "🚢 Sedang dikirim (Laut)"
                      : isWaterRoute
                      ? "🚚 Sedang dikirim (Darat - Menuju Pelabuhan)"
                      : "🚚 Sedang dikirim (Darat)"}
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
                  <div className="mt-2 space-y-1.5 border-t border-dashed border-neutral-200 pt-2">
                    <div
                      className={`inline-block rounded-full px-2 py-px text-[11px] font-medium ${
                        v.shipment.receivedConfirmed
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-amber-100 text-amber-700"
                      }`}
                    >
                      {v.shipment.receivedConfirmed
                        ? "✓ Diterima (verifikasi admin)"
                        : "⏳ Menunggu konfirmasi admin"}
                    </div>
                    {!v.shipment.receivedConfirmed && (
                      <a
                        href={`/admin/barang-masuk?ref_kopdes=${v.to.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-center text-[10.5px] font-bold text-blue-600 hover:text-blue-700 hover:underline mt-1 cursor-pointer"
                      >
                        Konfirmasi Penerimaan Koperasi (Admin) &rarr;
                      </a>
                    )}
                  </div>
                )}
                {v.arrived ? (
                  <button
                    onClick={() => onRemove(v.shipment.id)}
                    className="mt-3.5 w-full rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-700 py-2 text-xs font-bold transition cursor-pointer text-center border-0"
                  >
                    Hapus Riwayat Pengiriman
                  </button>
                ) : (
                  <div className="mt-3.5 text-center text-[10.5px] font-bold text-orange-700 bg-orange-50 px-2.5 py-2 rounded-xl border border-orange-100/50 leading-relaxed">
                    ⚡ Pengiriman dalam perjalanan (tidak dapat dibatalkan)
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
          </Fragment>
        );
      })}
    </>
  );
}
