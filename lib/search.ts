import type { AppData, EntityKind } from "./types";
import { sdCache, type PublicKoperasiMarker } from "./api/koperasi";
import { haversineKm } from "./geo";

/** Kata sambung / basa-basi yang diabaikan saat mencari. */
const STOPWORDS = new Set([
  "yang", "lagi", "di", "mana", "dimana", "ada", "gitu", "itu", "ini", "apa",
  "siapa", "kok", "dong", "ya", "nya", "aku", "saya", "kamu", "mau", "pengen",
  "tolong", "cek", "lihat", "daerah", "sekitar", "sekitarnya", "area", "sini",
  "ke", "dari", "buat", "untuk", "sedang", "adalah", "dengan", "dan", "atau",
  // kata kedekatan/waktu: "demand terdekat hari ini" = semua demand, urut jarak
  "terdekat", "dekat", "deket", "paling", "hari", "sekarang", "saat", "terbaru",
]);

const SUPPLY_HINTS = new Set([
  "supply", "suplai", "pasokan", "jual", "menjual", "jualan", "punya",
  "menyediakan", "sedia", "stok", "panen", "produsen", "surplus",
]);

const DEMAND_HINTS = new Set([
  "demand", "butuh", "kebutuhan", "membutuhkan", "perlu", "memerlukan",
  "cari", "mencari", "minta", "permintaan", "beli", "membeli", "pembeli",
]);

const KOPERASI_HINTS = new Set(["koperasi", "toko", "kios"]);

export interface SearchResult {
  kind: EntityKind;
  id: string;
  label: string;
  sub: string;
  lat: number;
  lng: number;
  score: number;
  /** Jarak dari titik acuan (GPS pengguna / koperasi terpilih), bila ada. */
  distanceKm?: number;
}

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

export interface SearchIntent {
  /** Jenis entitas yang diminta ("supply"/"demand"/"koperasi"), null = bebas. */
  kindFilter: EntityKind | null;
  /** Kata kunci produk setelah kata sambung & kata intent dibuang. */
  terms: string[];
}

/**
 * Urai kalimat pencarian jadi intent + kata kunci produk:
 * "yang surplus garam dimana" → { kindFilter: "supply", terms: ["garam"] }.
 * Dipakai juga untuk pencarian ranking produk antar koperasi (API).
 */
export function parseSearchIntent(query: string): SearchIntent {
  const tokens = tokenize(query);
  let kindFilter: EntityKind | null = null;
  const terms: string[] = [];
  for (const t of tokens) {
    if (SUPPLY_HINTS.has(t)) kindFilter = kindFilter ?? "supply";
    else if (DEMAND_HINTS.has(t)) kindFilter = kindFilter ?? "demand";
    else if (KOPERASI_HINTS.has(t)) kindFilter = kindFilter ?? "koperasi";
    else if (!STOPWORDS.has(t)) terms.push(t);
  }
  return { kindFilter, terms };
}

/**
 * Pencarian sederhana bergaya natural: "yang lagi supply ikan dimana" →
 * intent = supply, kata kunci = "ikan" (dicocokkan ke nama barang,
 * kategori, produk koperasi, dan kontributor).
 *
 * Bila `origin` diberikan (posisi GPS pengguna / koperasi terpilih),
 * hasil diurutkan skor lalu JARAK — "demand terdekat" jadi bermakna.
 */
export function searchEntities(
  query: string,
  data: AppData,
  publicKoperasi: PublicKoperasiMarker[] = [],
  origin: { lat: number; lng: number } | null = null
): SearchResult[] {
  if (tokenize(query).length === 0) return [];
  const { kindFilter, terms } = parseSearchIntent(query);

  const results: SearchResult[] = [];

  const scoreOf = (haystack: string): number => {
    if (terms.length === 0) return 1; // hanya intent, cocokkan semua
    let score = 0;
    for (const term of terms) {
      if (haystack.includes(term)) score += 2;
    }
    return score;
  };

  if (kindFilter === null || kindFilter === "koperasi") {
    for (const k of data.koperasi) {
      const hay = `${k.name} ${k.category} ${k.products.join(" ")} ${
        k.notes ?? ""
      }`.toLowerCase();
      const score = scoreOf(hay);
      if (score > 0) {
        results.push({
          kind: "koperasi",
          id: k.id,
          label: k.name,
          sub: `${k.category}${k.verified ? " · ✓ terverifikasi" : ""}`,
          lat: k.lat,
          lng: k.lng,
          score: score + (kindFilter === "koperasi" ? 1 : 0),
        });
      }
    }
    for (const k of publicKoperasi) {
      const sd = sdCache.get(k.ref);
      const cachedProducts = sd
        ? [...sd.top_surplus, ...sd.top_demand].map((p) => p.nama_produk ?? "").join(" ")
        : "";
      const hay = `${k.name} ${k.category ?? ""} ${k.form ?? ""} ${
        k.address ?? ""
      } ${cachedProducts}`.toLowerCase();
      const score = scoreOf(hay);
      if (score > 0) {
        results.push({
          kind: "koperasi",
          id: k.ref,
          label: k.name,
          sub: `${k.category ?? "Koperasi"}${
            k.status === "Approved" ? " · ✓ resmi" : ""
          }`,
          lat: k.lat,
          lng: k.lng,
          score: score + (kindFilter === "koperasi" ? 1 : 0),
        });
      }
    }
  }

  if (kindFilter === null || kindFilter !== "koperasi") {
    for (const f of data.feedback) {
      if (kindFilter && f.kind !== kindFilter) continue;
      const hay = `${f.item} ${f.category} ${f.contributor ?? ""} ${
        f.notes ?? ""
      }`.toLowerCase();
      const score = scoreOf(hay);
      if (score > 0) {
        results.push({
          kind: f.kind,
          id: f.id,
          label: f.item,
          sub: `${f.qty} ${f.unit} · ${f.category}${
            f.contributor ? ` · ${f.contributor}` : ""
          }`,
          lat: f.lat,
          lng: f.lng,
          score: score + (kindFilter ? 1 : 0),
        });
      }
    }
  }

  if (origin) {
    for (const r of results) {
      r.distanceKm = haversineKm(origin.lat, origin.lng, r.lat, r.lng);
    }
  }

  return results
    .sort(
      (a, b) =>
        b.score - a.score ||
        (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity)
    )
    .slice(0, 8);
}
