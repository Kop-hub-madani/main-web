import type { FeedbackPoint, Koperasi } from "./types";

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

export interface DemandMatch {
  demand: FeedbackPoint;
  koperasi: Koperasi;
  distanceKm: number;
}

/** Hubungkan setiap titik demand dengan koperasi terdekat. */
export function matchDemandToKoperasi(
  demands: FeedbackPoint[],
  koperasi: Koperasi[]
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
