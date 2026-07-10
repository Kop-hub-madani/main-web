import { apiFetch } from "./client";
import type {
  BarangMasukProduk,
  DataSource,
  InventarisProduk,
  PaginatedResponse,
  ProfilKoperasi,
} from "./types";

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
