import { apiFetch } from "./client";
import type {
  ApproveSetoranResponse,
  PaginatedResponse,
  PendingSetoranItem,
  RejectSetoranResponse,
} from "./types";

export async function listPending(
  koperasiRef: string,
  limit = 20,
  offset = 0
): Promise<PaginatedResponse<PendingSetoranItem>> {
  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  return apiFetch<PaginatedResponse<PendingSetoranItem>>(
    `/api/v1/koperasi/${encodeURIComponent(koperasiRef)}/setoran/pending?${params}`
  );
}

export async function approve(
  koperasiRef: string,
  barangMasukRef: string
): Promise<ApproveSetoranResponse> {
  return apiFetch<ApproveSetoranResponse>(
    `/api/v1/koperasi/${encodeURIComponent(koperasiRef)}/setoran/${encodeURIComponent(barangMasukRef)}/approve`,
    { method: "POST" }
  );
}

export async function reject(
  koperasiRef: string,
  barangMasukRef: string,
  alasan?: string
): Promise<RejectSetoranResponse> {
  return apiFetch<RejectSetoranResponse>(
    `/api/v1/koperasi/${encodeURIComponent(koperasiRef)}/setoran/${encodeURIComponent(barangMasukRef)}/reject`,
    {
      method: "POST",
      body: alasan ? { alasan } : {},
    }
  );
}
