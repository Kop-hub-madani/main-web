import { apiFetch, ApiError } from "./client";
import { parseKoordinat } from "@/lib/geo";
import type {
  BarangMasukProduk,
  DataSource,
  InventarisProduk,
  PaginatedResponse,
  ProfilKoperasi,
  ProfilKoperasiPublic,
  SupplyDemandKoperasi,
  SupplyDemandSummary,
  TanyaKoperasiResponse,
} from "./types";

const PUBLIC_KOPERASI_PAGE_SIZE = 100;

export async function listPublicKoperasi(
  limit = PUBLIC_KOPERASI_PAGE_SIZE,
  offset = 0
): Promise<PaginatedResponse<ProfilKoperasi>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  return apiFetch<PaginatedResponse<ProfilKoperasi>>(
    `/api/v1/public/koperasi?${params}`,
    { skipAuthRedirect: true }
  );
}

/** Ambil semua koperasi publik dengan menghalaman otomatis sampai `total`. */
export async function listAllPublicKoperasi(
  pageSize = PUBLIC_KOPERASI_PAGE_SIZE
): Promise<ProfilKoperasi[]> {
  const first = await listPublicKoperasi(pageSize, 0);
  const items = [...first.items];
  for (let offset = pageSize; offset < first.total; offset += pageSize) {
    const page = await listPublicKoperasi(pageSize, offset);
    items.push(...page.items);
  }
  return items;
}

/**
 * Detail satu koperasi publik + analisis supply & demand
 * (top surplus, top demand, komoditas desa wilayahnya).
 */
export async function getPublicKoperasiDetail(
  koperasiRef: string,
  top = 5
): Promise<ProfilKoperasiPublic | null> {
  const params = new URLSearchParams({
    koperasi_ref: koperasiRef,
    top: String(top),
  });
  const res = await apiFetch<PaginatedResponse<ProfilKoperasiPublic>>(
    `/api/v1/public/koperasi?${params}`,
    { skipAuthRedirect: true }
  );
  return res.items[0] ?? null;
}

/**
 * Analisis supply & demand satu koperasi (lebih detail dari list publik):
 * stok / total masuk / total keluar per produk + profil koperasinya.
 */
export async function getKoperasiSupplyDemand(
  koperasiRef: string,
  top = 5
): Promise<SupplyDemandKoperasi> {
  const params = new URLSearchParams({ top: String(top) });
  return apiFetch<SupplyDemandKoperasi>(
    `/api/v1/public/koperasi/${encodeURIComponent(koperasiRef)}/supply-demand?${params}`,
    { skipAuthRedirect: true }
  );
}

// Cache per koperasi_ref — dipakai popup peta & mesin rekomendasi distribusi.
export const sdCache = new Map<string, SupplyDemandKoperasi>();

export async function getKoperasiSupplyDemandCached(
  koperasiRef: string,
  top = 5
): Promise<SupplyDemandKoperasi> {
  const hit = sdCache.get(koperasiRef);
  if (hit) return hit;
  const detail = await getKoperasiSupplyDemand(koperasiRef, top);
  sdCache.set(koperasiRef, detail);
  return detail;
}

/**
 * Prefetch supply-demand banyak koperasi dengan concurrency terbatas.
 * Browser hanya punya ~6 koneksi per host — menembakkan 1000+ request
 * sekaligus membuat request interaktif (tanya AI, ranking produk)
 * mengantre bermenit-menit. Sisakan slot dengan maksimal 3 paralel.
 */
export async function prefetchSupplyDemand(
  refs: string[],
  concurrency = 3
): Promise<void> {
  let i = 0;
  async function worker(): Promise<void> {
    while (i < refs.length) {
      const ref = refs[i++];
      try {
        await getKoperasiSupplyDemandCached(ref);
      } catch {
        // gagal satu koperasi tidak menghentikan prefetch lainnya
      }
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(concurrency, refs.length) }, worker)
  );
}

/**
 * Verdict kecukupan pasokan sebuah koperasi terhadap kebutuhannya:
 * - "defisit"   — ada produk yang kebutuhannya tidak tercukupi (surplus < 0)
 * - "mendekati" — ada produk seimbang / sisa stoknya tipis (mendekati defisit)
 * - "surplus"   — semua produk tercukupi
 * - "kosong"    — belum ada data produk
 */
export type SupplyDemandVerdict = "surplus" | "mendekati" | "defisit" | "kosong";

const NEAR_DEFICIT_THRESHOLD = 10;

export function supplyDemandVerdict(
  sd: SupplyDemandSummary
): SupplyDemandVerdict {
  const seen = new Set<string>();
  const products = [...sd.top_surplus, ...sd.top_demand].filter((p) => {
    const key = p.produk_sample_id ?? p.nama_produk ?? "";
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (products.length === 0) return "kosong";
  if (products.some((p) => p.status === "defisit" || p.surplus < 0)) {
    return "defisit";
  }
  if (
    products.some(
      (p) => p.status === "seimbang" || p.surplus <= NEAR_DEFICIT_THRESHOLD
    )
  ) {
    return "mendekati";
  }
  return "surplus";
}

export interface PublicKoperasiMarker {
  ref: string;
  name: string;
  lat: number;
  lng: number;
  status: string | null;
  category: string | null;
  form: string | null;
  address: string | null;
  postalCode: string | null;
  initialCapital: number | null;
  about: string | null;
}

/** Ubah hasil API jadi marker peta; koperasi tanpa koordinat valid diabaikan. */
export function toPublicKoperasiMarkers(
  items: ProfilKoperasi[]
): PublicKoperasiMarker[] {
  const markers: PublicKoperasiMarker[] = [];
  for (const item of items) {
    const coord = parseKoordinat(item.koordinat_dibulatkan);
    if (!coord) continue;
    markers.push({
      ref: item.koperasi_ref,
      name: item.nama_koperasi ?? item.koperasi_ref,
      lat: coord[0],
      lng: coord[1],
      status: item.status_registrasi,
      category: item.kategori_usaha,
      form: item.bentuk_koperasi,
      address: item.alamat_lengkap,
      postalCode: item.kode_pos,
      initialCapital: item.modal_awal,
      about: item.tentang_koperasi,
    });
  }
  return markers;
}

/**
 * Tanya AI (Gemini) tentang satu koperasi — penjualan, produk terlaris, dsb.
 * Endpoint publik, tidak butuh login.
 */
export async function tanyaKoperasi(
  koperasiRef: string,
  pertanyaan: string
): Promise<TanyaKoperasiResponse> {
  return apiFetch<TanyaKoperasiResponse>(
    `/api/v1/koperasi/${encodeURIComponent(koperasiRef)}/tanya`,
    { method: "POST", body: { pertanyaan }, skipAuthRedirect: true }
  );
}

export async function getProfil(koperasiRef: string): Promise<ProfilKoperasi> {
  return apiFetch<ProfilKoperasi>(
    `/api/v1/koperasi/${encodeURIComponent(koperasiRef)}`
  );
}

export async function listInventaris(
  koperasiRef: string,
  source: DataSource = "team",
  limit = 50,
  offset = 0
): Promise<PaginatedResponse<InventarisProduk>> {
  const params = new URLSearchParams({
    source,
    limit: String(limit),
    offset: String(offset),
  });
  return apiFetch<PaginatedResponse<InventarisProduk>>(
    `/api/v1/koperasi/${encodeURIComponent(koperasiRef)}/inventaris?${params}`
  );
}

export async function listBarangMasuk(
  koperasiRef: string,
  source: DataSource = "team",
  limit = 50,
  offset = 0
): Promise<PaginatedResponse<BarangMasukProduk>> {
  const params = new URLSearchParams({
    source,
    limit: String(limit),
    offset: String(offset),
  });
  return apiFetch<PaginatedResponse<BarangMasukProduk>>(
    `/api/v1/koperasi/${encodeURIComponent(koperasiRef)}/barang-masuk?${params}`
  );
}

export interface ProductRankingItem {
  koperasi_ref: string;
  nama_koperasi: string;
  alamat_lengkap: string;
  produk_cocok: string[];
  stok: number;
  total_masuk: number;
  total_keluar: number;
  supply: number;
  status: string;
}

export async function fetchProductSupplyDemand(
  produk: string,
  urutan: "supply" | "demand" = "supply",
  limit = 10,
  offset = 0
): Promise<PaginatedResponse<ProductRankingItem>> {
  const params = new URLSearchParams({
    produk,
    urutan,
    limit: String(limit),
    offset: String(offset),
  });
  // Timeout pendek + satu kali retry: koneksi keep-alive yang basi ke
  // backend bisa menggantung; percobaan kedua membuka koneksi baru.
  try {
    return await apiFetch<PaginatedResponse<ProductRankingItem>>(
      `/api/v1/public/produk/supply-demand?${params}`,
      { skipAuthRedirect: true, timeoutMs: 8_000 }
    );
  } catch (err) {
    if (err instanceof ApiError) throw err; // error dari server, jangan retry
    return apiFetch<PaginatedResponse<ProductRankingItem>>(
      `/api/v1/public/produk/supply-demand?${params}`,
      { skipAuthRedirect: true, timeoutMs: 8_000 }
    );
  }
}
