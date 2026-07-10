import type { KoperasiLike, Shipment } from "./types";
import { haversineKm } from "./geo";

export interface ShipmentView {
  shipment: Shipment;
  from: KoperasiLike;
  to: KoperasiLike;
  /** Progres perjalanan 0..1 */
  t: number;
  arrived: boolean;
  remainingMs: number;
  distanceKm: number;
  /** Posisi truk saat ini. */
  pos: [number, number];
  /** Seluruh rute (mengikuti jalan bila tersedia). */
  routeCoords: [number, number][];
  /** Bagian rute yang sudah ditempuh, diakhiri posisi truk. */
  traveled: [number, number][];
}

/**
 * Posisi & jejak pada polyline berdasarkan fraksi jarak tempuh (0..1),
 * supaya kecepatan truk konstan mengikuti panjang tiap segmen jalan.
 */
function alongRoute(
  coords: [number, number][],
  t: number
): { pos: [number, number]; traveled: [number, number][] } {
  if (coords.length < 2 || t <= 0) {
    return { pos: coords[0], traveled: [coords[0]] };
  }
  const segLens = [];
  let total = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const len = haversineKm(
      coords[i][0],
      coords[i][1],
      coords[i + 1][0],
      coords[i + 1][1]
    );
    segLens.push(len);
    total += len;
  }
  if (total === 0 || t >= 1) {
    return { pos: coords[coords.length - 1], traveled: [...coords] };
  }
  let remaining = t * total;
  const traveled: [number, number][] = [coords[0]];
  for (let i = 0; i < segLens.length; i++) {
    if (remaining <= segLens[i]) {
      const f = segLens[i] === 0 ? 0 : remaining / segLens[i];
      const pos: [number, number] = [
        coords[i][0] + (coords[i + 1][0] - coords[i][0]) * f,
        coords[i][1] + (coords[i + 1][1] - coords[i][1]) * f,
      ];
      traveled.push(pos);
      return { pos, traveled };
    }
    remaining -= segLens[i];
    traveled.push(coords[i + 1]);
  }
  return { pos: coords[coords.length - 1], traveled };
}

export function resolveShipments(
  shipments: Shipment[],
  koperasi: KoperasiLike[],
  now: number
): ShipmentView[] {
  const byId = new Map(koperasi.map((k) => [k.id, k]));
  const views: ShipmentView[] = [];
  for (const s of shipments) {
    const from = byId.get(s.fromKoperasiId);
    const to = byId.get(s.toKoperasiId);
    if (!from || !to) continue; // koperasi sudah dihapus
    const t = Math.min(1, Math.max(0, (now - s.departAt) / s.durationMs));
    const routeCoords: [number, number][] =
      s.route && s.route.coords.length >= 2
        ? s.route.coords
        : [
            [from.lat, from.lng],
            [to.lat, to.lng],
          ];
    const { pos, traveled } = alongRoute(routeCoords, t);
    views.push({
      shipment: s,
      from,
      to,
      t,
      arrived: t >= 1,
      remainingMs: Math.max(0, s.departAt + s.durationMs - now),
      distanceKm:
        s.route?.distanceKm ?? haversineKm(from.lat, from.lng, to.lat, to.lng),
      pos,
      routeCoords,
      traveled,
    });
  }
  return views.sort((a, b) => b.shipment.createdAt - a.shipment.createdAt);
}

export function formatRemaining(ms: number): string {
  const totalSec = Math.ceil(ms / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}
