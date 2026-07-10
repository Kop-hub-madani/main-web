import { haversineKm } from "./geo";

export interface RouteResult {
  coords: [number, number][]; // [lat, lng]
  distanceKm: number;
}

/**
 * Cari rute jalan asli (driving) lewat OSRM publik milik proyek OpenStreetMap.
 * Kalau gagal (offline / rate limit), fallback ke garis lurus supaya
 * pengiriman tetap jalan.
 */
export async function fetchRoute(
  from: [number, number],
  to: [number, number]
): Promise<RouteResult> {
  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${from[1]},${from[0]};${to[1]},${to[0]}` +
      `?overview=full&geometries=geojson`;
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
    if (!res.ok) throw new Error(`OSRM ${res.status}`);
    const json = (await res.json()) as {
      code: string;
      routes?: {
        distance: number;
        geometry: { coordinates: [number, number][] };
      }[];
    };
    const route = json.routes?.[0];
    if (json.code !== "Ok" || !route) throw new Error("Rute tidak ditemukan");
    return {
      // GeoJSON pakai [lng, lat] → balik jadi [lat, lng]
      coords: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distanceKm: route.distance / 1000,
    };
  } catch {
    return {
      coords: [from, to],
      distanceKm: haversineKm(from[0], from[1], to[0], to[1]),
    };
  }
}
