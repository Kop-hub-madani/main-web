import type { FeedbackPoint, KoperasiLike } from "./types";

const EARTH_RADIUS_KM = 6371;

export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

/** Parse string "lat, lng" (mis. field `koordinat_dibulatkan` dari API) jadi tuple. */
export function parseKoordinat(
  value: string | null | undefined
): [number, number] | null {
  if (!value) return null;
  const parts = value.split(",").map((p) => Number(p.trim()));
  if (parts.length !== 2 || parts.some((n) => Number.isNaN(n))) return null;
  return [parts[0], parts[1]];
}

export interface DemandMatch {
  demand: FeedbackPoint;
  koperasi: KoperasiLike;
  distanceKm: number;
}

/** Hubungkan setiap titik demand dengan koperasi terdekat. */
export function matchDemandToKoperasi(
  demands: FeedbackPoint[],
  koperasi: KoperasiLike[]
): DemandMatch[] {
  if (koperasi.length === 0) return [];
  return demands
    .filter((d) => d.kind === "demand")
    .map((demand) => {
      let best = koperasi[0];
      let bestDist = haversineKm(demand.lat, demand.lng, best.lat, best.lng);
      for (const k of koperasi.slice(1)) {
        const dist = haversineKm(demand.lat, demand.lng, k.lat, k.lng);
        if (dist < bestDist) {
          best = k;
          bestDist = dist;
        }
      }
      return { demand, koperasi: best, distanceKm: bestDist };
    });
}

export interface SupplyMatch {
  supply: FeedbackPoint;
  koperasi: KoperasiLike;
  distanceKm: number;
}

/** Hubungkan setiap titik supply dengan koperasi terdekat. */
export function matchSupplyToKoperasi(
  supplies: FeedbackPoint[],
  koperasi: KoperasiLike[]
): SupplyMatch[] {
  if (koperasi.length === 0) return [];
  return supplies
    .filter((s) => s.kind === "supply")
    .map((supply) => {
      let best = koperasi[0];
      let bestDist = haversineKm(supply.lat, supply.lng, best.lat, best.lng);
      for (const k of koperasi.slice(1)) {
        const dist = haversineKm(supply.lat, supply.lng, k.lat, k.lng);
        if (dist < bestDist) {
          best = k;
          bestDist = dist;
        }
      }
      return { supply, koperasi: best, distanceKm: bestDist };
    });
}
