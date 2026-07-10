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

export interface AppData {
  koperasi: Koperasi[];
  feedback: FeedbackPoint[];
  shipments: Shipment[];
}
