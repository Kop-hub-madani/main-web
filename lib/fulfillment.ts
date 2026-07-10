import type { FeedbackPoint, Shipment } from "./types";
import type { DemandMatch } from "./geo";

/**
 * Pemenuhan demand oleh pengiriman antar koperasi:
 * pengiriman yang sudah TIBA di koperasi terdekat sebuah demand, dengan
 * barang yang cocok, mengurangi jumlah kebutuhan demand tersebut.
 * Demand yang jumlahnya sudah tercukupi berhenti menjadi demand
 * (tidak dihitung di statistik, zona merah, dan garis koneksi).
 */

export interface DemandFulfillment {
  demandId: string;
  /** Jumlah yang sudah dipenuhi, dalam satuan demand. */
  deliveredQty: number;
  /** Sisa kebutuhan, dalam satuan demand (0 = terpenuhi penuh). */
  remainingQty: number;
  fulfilled: boolean;
  /** Pengiriman yang berkontribusi memenuhi demand ini. */
  sources: Shipment[];
}

export interface FulfilledDemand {
  point: FeedbackPoint;
  info: DemandFulfillment;
  /** Nama koperasi asal pengiriman yang memenuhi. */
  fromNames: string[];
}

/** Konversi satuan berat ke kg supaya "1 ton" bisa menutup demand "500 kg". */
const WEIGHT_FACTOR: Record<string, number> = {
  g: 0.001,
  gram: 0.001,
  ons: 0.1,
  kg: 1,
  kilo: 1,
  kilogram: 1,
  kuintal: 100,
  kwintal: 100,
  ton: 1000,
};

/**
 * Satuan dinormalkan ke "grup" perbandingan. Satuan berat dikonversi ke kg;
 * satuan lain (butir, liter, ekor, …) dibandingkan apa adanya (1:1).
 * Sufiks periode diabaikan: "kg/bulan" → "kg".
 */
function baseOf(unit: string | undefined): { factor: number; group: string } {
  const u = (unit ?? "").trim().toLowerCase().split("/")[0].trim();
  const factor = WEIGHT_FACTOR[u];
  if (factor !== undefined) return { factor, group: "berat" };
  return { factor: 1, group: u || "*" };
}

function tokensOf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\s]/gu, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !(t in WEIGHT_FACTOR));
}

/**
 * Barang pengiriman dianggap cocok dengan barang demand bila ada kata
 * yang beririsan (mis. demand "Beras" ↔ kiriman "Beras 1 ton",
 * demand "Telur ayam" ↔ kiriman "telur").
 */
export function itemMatches(demandItem: string, shipmentItem: string): boolean {
  const d = tokensOf(demandItem);
  const s = tokensOf(shipmentItem);
  if (d.length === 0 || s.length === 0) {
    return demandItem.trim().toLowerCase() === shipmentItem.trim().toLowerCase();
  }
  return d.some((dt) => s.some((st) => st.includes(dt) || dt.includes(st)));
}

/**
 * Hitung pemenuhan tiap demand dari pengiriman yang sudah tiba.
 *
 * Aturan alokasi:
 * - Hanya pengiriman yang sudah tiba (now ≥ berangkat + durasi) yang dihitung,
 *   urut waktu tiba; demand dilayani urut waktu dibuat (yang lama duluan).
 * - Pengiriman memenuhi demand yang koperasi terdekatnya = koperasi tujuan
 *   pengiriman dan barangnya cocok (`itemMatches`).
 * - Pengiriman tanpa `qty` dianggap cukup untuk semua demand yang cocok.
 * - Satuan berbeda grup (mis. kg vs butir) dibandingkan 1:1 apa adanya —
 *   penyederhanaan untuk demo.
 *
 * Hasil hanya berisi demand yang tersentuh pengiriman (delivered > 0);
 * demand lain tidak ada di map = belum tersentuh sama sekali.
 */
export function computeDemandFulfillment(
  matches: DemandMatch[],
  shipments: Shipment[],
  now: number
): Map<string, DemandFulfillment> {
  const state = matches
    .map((m) => {
      const base = baseOf(m.demand.unit);
      return {
        demand: m.demand,
        koperasiId: m.koperasi.id,
        base,
        remaining: m.demand.qty * base.factor,
        delivered: 0,
        sources: [] as Shipment[],
      };
    })
    .sort((a, b) => a.demand.createdAt - b.demand.createdAt);

function parseQtyAndUnit(item: string): { qty: number; unit: string } {
  const match = item.match(/(\d+(?:\.\d+)?)\s*([a-zA-Z]+)/);
  if (match) {
    return {
      qty: parseFloat(match[1]),
      unit: match[2],
    };
  }
  return { qty: 0, unit: "" };
}

  const activeShipments = [...shipments]
    .sort((a, b) => a.departAt - b.departAt);

  for (const s of activeShipments) {
    // Field qty/unit eksplisit menang; kalau kosong, coba parse dari teks
    // barang (mis. "Beras 1 ton").
    const parsed = parseQtyAndUnit(s.item);
    const qty = s.qty ?? parsed.qty;
    const sBase = baseOf(s.unit ?? parsed.unit);
    let capacity = qty > 0 ? qty * sBase.factor : Infinity;
    for (const d of state) {
      if (capacity <= 0) break;
      if (d.remaining <= 0) continue;
      if (d.koperasiId !== s.toKoperasiId) continue;
      if (!itemMatches(d.demand.item, s.item)) continue;
      const take = Math.min(capacity, d.remaining);
      d.remaining -= take;
      d.delivered += take;
      d.sources.push(s);
      if (capacity !== Infinity) capacity -= take;
    }
  }

  const result = new Map<string, DemandFulfillment>();
  for (const d of state) {
    if (d.delivered <= 0) continue;
    result.set(d.demand.id, {
      demandId: d.demand.id,
      deliveredQty: d.delivered / d.base.factor,
      remainingQty: Math.max(0, d.remaining) / d.base.factor,
      fulfilled: d.remaining <= 1e-6,
      sources: d.sources,
    });
  }
  return result;
}
