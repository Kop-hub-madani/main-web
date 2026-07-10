export type Category =
  | "Pangan & Sembako"
  | "Pertanian"
  | "Perikanan"
  | "Peternakan"
  | "Kerajinan"
  | "Jasa"
  | "Lainnya";

export const CATEGORIES: Category[] = [
  "Pangan & Sembako",
  "Pertanian",
  "Perikanan",
  "Peternakan",
  "Kerajinan",
  "Jasa",
  "Lainnya",
];

export interface Koperasi {
  id: string;
  kind: "koperasi";
  name: string;
  lat: number;
  lng: number;
  category: Category;
  products: string[];
  verified: boolean;
  phone?: string;
  notes?: string;
  createdAt: number;
}

/**
 * Bentuk minimal koperasi yang cukup untuk pencocokan jarak, pengiriman,
 * dan pencarian — dipenuhi baik oleh koperasi lokal (`Koperasi`) maupun
 * koperasi resmi dari API publik (`PublicKoperasiMarker`).
 */
export interface KoperasiLike {
  id: string;
  name: string;
  lat: number;
  lng: number;
  products?: string[];
}

export type VerifyStatus = "pending" | "approved" | "rejected";

export interface FeedbackPoint {
  id: string;
  kind: "demand" | "supply";
  item: string;
  lat: number;
  lng: number;
  category: Category;
  qty: number;
  unit: string;
  contributor?: string;
  notes?: string;
  /** Diverifikasi admin koperasi. Kiriman baru dari anggota = pending. */
  status: VerifyStatus;
  createdAt: number;
}

export type MapEntity = Koperasi | FeedbackPoint;

export type EntityKind = MapEntity["kind"];

export interface Shipment {
  id: string;
  fromKoperasiId: string;
  toKoperasiId: string;
  item: string;
  /** Jumlah barang yang dikirim; kosong = dianggap cukup memenuhi demand. */
  qty?: number;
  unit?: string;
  /** Waktu berangkat (ms epoch); posisi truk dihitung dari sini. */
  departAt: number;
  /** Lama perjalanan dalam ms (default 2 menit). */
  durationMs: number;
  /** Rute jalan asli dari OSRM; kalau tidak ada, fallback garis lurus. */
  route?: {
    coords: [number, number][]; // [lat, lng]
    distanceKm: number;
  };
  /** Dikonfirmasi diterima oleh admin koperasi tujuan. */
  receivedConfirmed?: boolean;
  createdAt: number;
}

/** Posisi pengguna dari GPS browser (Geolocation API). */
export interface UserLocation {
  lat: number;
  lng: number;
  /** Radius akurasi dalam meter (dipakai untuk lingkaran di peta). */
  accuracy: number;
  /** Arah hadap (derajat dari utara), null kalau perangkat tidak mendukung. */
  heading: number | null;
  /** Kecepatan m/detik, null kalau tidak tersedia. */
  speed: number | null;
  updatedAt: number;
}

export interface AppData {
  koperasi: Koperasi[];
  feedback: FeedbackPoint[];
  shipments: Shipment[];
}
