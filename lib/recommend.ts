import { haversineKm } from "./geo";
import {
  getKoperasiSupplyDemandCached,
  type PublicKoperasiMarker,
} from "./api/koperasi";
import type { ProdukSupplyDemand, SupplyDemandSummary } from "./api/types";

/**
 * Rekomendasi stok & distribusi berbasis data berjalan koperasi
 * (stok, arus masuk/keluar, surplus/defisit) — poin briefing kopdes:
 * "AI merekomendasikan stok butuhnya berapa, anggota bisa mempersiapkan".
 */

export interface StockAdvice {
  product: ProdukSupplyDemand;
  action: "tambah" | "salurkan";
  qty: number;
  reason: string;
}

function productKey(p: ProdukSupplyDemand): string {
  return p.produk_sample_id ?? (p.nama_produk ?? "").trim().toLowerCase();
}

function dedupeProducts(sd: SupplyDemandSummary): ProdukSupplyDemand[] {
  const seen = new Set<string>();
  return [...sd.top_demand, ...sd.top_surplus].filter((p) => {
    const key = productKey(p);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const LOW_STOCK = 10; // selaras NEAR_DEFICIT_THRESHOLD di api/koperasi
const IDLE_SURPLUS = 50;

export function stockAdvice(sd: SupplyDemandSummary): StockAdvice[] {
  const advice: StockAdvice[] = [];
  for (const p of dedupeProducts(sd)) {
    const unit = p.unit ?? "unit";
    if (p.status === "defisit" || p.surplus < 0) {
      const shortage = Math.abs(Math.min(p.surplus, 0));
      const buffer = Math.max(Math.ceil(p.total_keluar * 0.25), 5);
      advice.push({
        product: p,
        action: "tambah",
        qty: shortage + buffer,
        reason: `defisit ${shortage.toLocaleString("id-ID")} ${unit}, arus keluar ${p.total_keluar.toLocaleString("id-ID")}`,
      });
    } else if (p.status === "seimbang" || p.surplus <= LOW_STOCK) {
      advice.push({
        product: p,
        action: "tambah",
        qty: Math.max(LOW_STOCK * 2 - p.surplus, 5),
        reason: `sisa stok tipis (+${p.surplus.toLocaleString("id-ID")} ${unit})`,
      });
    } else if (p.total_keluar === 0 && p.surplus >= IDLE_SURPLUS) {
      advice.push({
        product: p,
        action: "salurkan",
        qty: Math.floor(p.surplus / 2),
        reason: `surplus ${p.surplus.toLocaleString("id-ID")} ${unit} belum ada arus keluar`,
      });
    }
  }
  // Kebutuhan (tambah) selalu di atas; yang paling defisit duluan.
  return advice
    .sort((a, b) => {
      if (a.action !== b.action) return a.action === "tambah" ? -1 : 1;
      return a.product.surplus - b.product.surplus;
    })
    .slice(0, 5);
}

export interface SupplySource {
  koperasi: PublicKoperasiMarker;
  product: ProdukSupplyDemand;
  distanceKm: number;
  /** true kalau dicocokkan lewat kemiripan nama (produk serupa), bukan ID persis. */
  similar: boolean;
}

// Nama produk antar koperasi tidak seragam ("GULAKU" vs "Gula" vs
// "GULA PASIR"), jadi pencocokan pakai token nama + aturan prefix + sinonim.
const NAME_STOPWORDS = new Set([
  "pack", "botol", "pouch", "bantal", "mini", "liter", "litre", "ml", "gr",
  "gram", "kg", "pcs", "buah", "isi", "subsidi", "medium", "premium",
]);

const SYNONYMS: Record<string, string> = {
  elpiji: "lpg",
  gas: "lpg",
  minyakita: "minyak",
};

export function nameTokens(name: string | null): string[] {
  if (!name) return [];
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !NAME_STOPWORDS.has(t))
    .map((t) => SYNONYMS[t] ?? t);
}

export function tokensMatch(a: string, b: string): boolean {
  if (a === b) return true;
  return a.length >= 4 && b.length >= 4 && (a.startsWith(b) || b.startsWith(a));
}

function productsSimilar(a: ProdukSupplyDemand, b: ProdukSupplyDemand): boolean {
  const ta = nameTokens(a.nama_produk);
  const tb = nameTokens(b.nama_produk);
  return ta.some((x) => tb.some((y) => tokensMatch(x, y)));
}

/**
 * Matchmaking distribusi: untuk tiap produk yang dibutuhkan `target`,
 * cari koperasi terdekat yang surplus produk sama — persis (produk_sample_id)
 * atau serupa (kemiripan nama). Mengembalikan map productKey → sumber terbaik
 * (match persis menang, lalu yang terdekat).
 */
export async function findNearestSupply(
  target: PublicKoperasiMarker,
  needs: ProdukSupplyDemand[],
  allKoperasi: PublicKoperasiMarker[],
  maxCandidates = 12
): Promise<Map<string, SupplySource>> {
  const sources = new Map<string, SupplySource>();
  if (needs.length === 0) return sources;

  const candidates = allKoperasi
    .filter((k) => k.ref !== target.ref && k.status === "Approved")
    .map((k) => ({
      k,
      distanceKm: haversineKm(target.lat, target.lng, k.lat, k.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, maxCandidates);

  const results = await Promise.allSettled(
    candidates.map(async ({ k, distanceKm }) => ({
      k,
      distanceKm,
      sd: await getKoperasiSupplyDemandCached(k.ref),
    }))
  );

  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    const { k, distanceKm, sd } = r.value;
    for (const p of sd.top_surplus) {
      if (p.status !== "surplus" || p.surplus <= 0) continue;
      for (const need of needs) {
        const exact = productKey(p) === productKey(need);
        if (!exact && !productsSimilar(p, need)) continue;
        const key = productKey(need);
        const existing = sources.get(key);
        const better =
          !existing ||
          (exact && existing.similar) ||
          (exact === !existing.similar && distanceKm < existing.distanceKm);
        if (better) {
          sources.set(key, {
            koperasi: k,
            product: p,
            distanceKm,
            similar: !exact,
          });
        }
      }
    }
  }
  return sources;
}

export interface DemandTarget {
  koperasi: PublicKoperasiMarker;
  product: ProdukSupplyDemand;
  distanceKm: number;
  similar: boolean;
}

export async function findNearestDemand(
  source: PublicKoperasiMarker,
  surpluses: ProdukSupplyDemand[],
  allKoperasi: PublicKoperasiMarker[],
  maxCandidates = 12
): Promise<Map<string, DemandTarget>> {
  const targets = new Map<string, DemandTarget>();
  if (surpluses.length === 0) return targets;

  const candidates = allKoperasi
    .filter((k) => k.ref !== source.ref && k.status === "Approved")
    .map((k) => ({
      k,
      distanceKm: haversineKm(source.lat, source.lng, k.lat, k.lng),
    }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, maxCandidates);

  const results = await Promise.allSettled(
    candidates.map(async ({ k, distanceKm }) => ({
      k,
      distanceKm,
      sd: await getKoperasiSupplyDemandCached(k.ref),
    }))
  );

  for (const r of results) {
    if (r.status !== "fulfilled") continue;
    const { k, distanceKm, sd } = r.value;
    for (const p of sd.top_demand) {
      if (p.status !== "defisit" && p.surplus >= 0) continue;
      for (const surplus of surpluses) {
        const exact = productKey(p) === productKey(surplus);
        if (!exact && !productsSimilar(p, surplus)) continue;
        const key = productKey(surplus);
        const existing = targets.get(key);
        const better =
          !existing ||
          (exact && existing.similar) ||
          (exact === !existing.similar && distanceKm < existing.distanceKm);
        if (better) {
          targets.set(key, {
            koperasi: k,
            product: p,
            distanceKm,
            similar: !exact,
          });
        }
      }
    }
  }
  return targets;
}

export { productKey };
