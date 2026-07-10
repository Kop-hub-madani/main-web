import type { AppData, EntityKind } from "./types";
import type { PublicKoperasiMarker } from "./api/koperasi";

/** Kata sambung / basa-basi yang diabaikan saat mencari. */
const STOPWORDS = new Set([
  "yang", "lagi", "di", "mana", "dimana", "ada", "gitu", "itu", "ini", "apa",
  "siapa", "kok", "dong", "ya", "nya", "aku", "saya", "kamu", "mau", "pengen",
  "tolong", "cek", "lihat", "daerah", "sekitar", "area", "sini", "ke", "dari",
  "buat", "untuk", "sedang", "adalah", "dengan", "dan", "atau",
]);

const SUPPLY_HINTS = new Set([
  "supply", "suplai", "pasokan", "jual", "menjual", "jualan", "punya",
  "menyediakan", "sedia", "stok", "panen", "produsen",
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
}

function tokenize(q: string): string[] {
  return q
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Pencarian sederhana bergaya natural: "yang lagi supply ikan dimana" →
 * intent = supply, kata kunci = "ikan" (dicocokkan ke nama barang,
 * kategori, produk koperasi, dan kontributor).
 */
export function searchEntities(
  query: string,
  data: AppData,
  publicKoperasi: PublicKoperasiMarker[] = []
): SearchResult[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];

  let kindFilter: EntityKind | null = null;
  const terms: string[] = [];
  for (const t of tokens) {
    if (SUPPLY_HINTS.has(t)) kindFilter = kindFilter ?? "supply";
    else if (DEMAND_HINTS.has(t)) kindFilter = kindFilter ?? "demand";
    else if (KOPERASI_HINTS.has(t)) kindFilter = kindFilter ?? "koperasi";
    else if (!STOPWORDS.has(t)) terms.push(t);
  }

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
      const hay = `${k.name} ${k.category ?? ""} ${k.form ?? ""} ${
        k.address ?? ""
      }`.toLowerCase();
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

  return results.sort((a, b) => b.score - a.score).slice(0, 8);
}
