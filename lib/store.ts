import type { AppData, FeedbackPoint, Koperasi } from "./types";

const STORAGE_KEY = "koperasi-map-data-v2";

// Pusat area demo: Curug / Cukanggalih, Kabupaten Tangerang
export const MAP_CENTER: [number, number] = [-6.2605, 106.5615];
export const MAP_ZOOM = 14;

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

const seedKoperasi: Koperasi[] = [
  {
    id: "seed-k1",
    kind: "koperasi",
    name: "Koperasi Tani Makmur Curug",
    lat: -6.2591,
    lng: 106.5568,
    category: "Pertanian",
    products: ["Beras organik", "Sayur segar", "Pupuk kompos"],
    verified: true,
    phone: "0812-1111-2222",
    notes: "Melayani hasil tani desa Curug dan sekitarnya.",
    createdAt: 1751990400000,
  },
  {
    id: "seed-k2",
    kind: "koperasi",
    name: "Koperasi Sembako Cukanggalih",
    lat: -6.2528,
    lng: 106.5701,
    category: "Pangan & Sembako",
    products: ["Beras", "Minyak goreng", "Gula", "Telur"],
    verified: true,
    phone: "0813-3333-4444",
    createdAt: 1751990400000,
  },
  {
    id: "seed-k3",
    kind: "koperasi",
    name: "Koperasi Kerajinan Nirwana",
    lat: -6.2689,
    lng: 106.5722,
    category: "Kerajinan",
    products: ["Anyaman bambu", "Furnitur kayu"],
    verified: false,
    notes: "Menunggu verifikasi dinas koperasi.",
    createdAt: 1751990400000,
  },
  {
    id: "seed-k4",
    kind: "koperasi",
    name: "Koperasi Ternak Sejahtera",
    lat: -6.2712,
    lng: 106.5525,
    category: "Peternakan",
    products: ["Telur ayam kampung", "Susu kambing", "Daging ayam"],
    verified: true,
    createdAt: 1751990400000,
  },
];

const seedFeedbackRaw: Omit<FeedbackPoint, "status">[] = [
  {
    id: "seed-d1",
    kind: "demand",
    item: "Beras medium 5kg",
    lat: -6.2563,
    lng: 106.5629,
    category: "Pangan & Sembako",
    qty: 120,
    unit: "karung/bulan",
    contributor: "Warga RW 03",
    notes: "Kebutuhan rutin warung-warung kecil.",
    createdAt: 1751990400000,
  },
  {
    id: "seed-d2",
    kind: "demand",
    item: "Pupuk organik",
    lat: -6.2648,
    lng: 106.5493,
    category: "Pertanian",
    qty: 40,
    unit: "sak/bulan",
    contributor: "Kelompok Tani Padat Karya",
    createdAt: 1751990400000,
  },
  {
    id: "seed-d3",
    kind: "demand",
    item: "Telur ayam",
    lat: -6.2701,
    lng: 106.5651,
    category: "Peternakan",
    qty: 200,
    unit: "kg/bulan",
    contributor: "Pedagang pasar Curug",
    createdAt: 1751990400000,
  },
  {
    id: "seed-d4",
    kind: "demand",
    item: "Anyaman bambu untuk oleh-oleh",
    lat: -6.2489,
    lng: 106.5568,
    category: "Kerajinan",
    qty: 60,
    unit: "pcs/bulan",
    createdAt: 1751990400000,
  },
  {
    id: "seed-s1",
    kind: "supply",
    item: "Sayur segar hasil kebun",
    lat: -6.2617,
    lng: 106.5539,
    category: "Pertanian",
    qty: 90,
    unit: "kg/minggu",
    contributor: "Kebun Warga Curug Kulon",
    createdAt: 1751990400000,
  },
  {
    id: "seed-s2",
    kind: "supply",
    item: "Telur ayam kampung",
    lat: -6.2735,
    lng: 106.5561,
    category: "Peternakan",
    qty: 150,
    unit: "kg/bulan",
    contributor: "Peternak Nirwana Curug",
    createdAt: 1751990400000,
  },
  {
    id: "seed-s4",
    kind: "supply",
    item: "Ikan lele segar",
    lat: -6.2664,
    lng: 106.5768,
    category: "Perikanan",
    qty: 80,
    unit: "kg/minggu",
    contributor: "Kolam Pak Udin",
    notes: "Panen tiap Jumat, bisa antar sekitar Curug.",
    createdAt: 1751990400000,
  },
  {
    id: "seed-d5",
    kind: "demand",
    item: "Ikan nila konsumsi",
    lat: -6.2519,
    lng: 106.5476,
    category: "Perikanan",
    qty: 50,
    unit: "kg/minggu",
    contributor: "Warung Pecel Lele Bu Nur",
    createdAt: 1751990400000,
  },
  {
    id: "seed-s3",
    kind: "supply",
    item: "Keripik singkong",
    lat: -6.2554,
    lng: 106.5744,
    category: "Pangan & Sembako",
    qty: 300,
    unit: "bungkus/minggu",
    contributor: "UMKM Bu Siti",
    createdAt: 1751990400000,
  },
];

const seedFeedback: FeedbackPoint[] = seedFeedbackRaw.map((f) => ({
  ...f,
  status: "approved",
}));

function freshData(): AppData {
  return { koperasi: seedKoperasi, feedback: seedFeedback, shipments: [] };
}

export function loadData(): AppData {
  if (typeof window === "undefined") return freshData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (Array.isArray(parsed.koperasi) && Array.isArray(parsed.feedback)) {
        // migrasi data lama: belum ada `shipments` / `status` laporan
        return {
          ...parsed,
          shipments: parsed.shipments ?? [],
          feedback: parsed.feedback.map((f) => ({
            ...f,
            status: f.status ?? "approved",
          })),
        };
      }
    }
  } catch {
    // data korup → mulai ulang dari seed
  }
  const initial = freshData();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

export function saveData(data: AppData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetData(): AppData {
  const initial = freshData();
  saveData(initial);
  return initial;
}
