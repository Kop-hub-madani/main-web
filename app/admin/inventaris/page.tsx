"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { listInventaris } from "@/lib/api/koperasi";
import type { InventarisProduk } from "@/lib/api/types";
import { DataTable } from "@/components/admin/DataTable";
import { LoadingBlock } from "@/components/admin/LoadingBlock";
import { PageHeader } from "@/components/admin/PageHeader";
import { Pagination } from "@/components/admin/Pagination";

const PAGE_SIZE = 50;

export default function InventarisPage() {
  const session = getSession();
  const koperasiRef = session?.koperasi_ref ?? "";

  const [rows, setRows] = useState<InventarisProduk[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!koperasiRef) return;
    setLoading(true);
    setError("");
    try {
      const res = await listInventaris(koperasiRef, "team", PAGE_SIZE, offset);
      setRows(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.detail : "Gagal memuat inventaris."
      );
    } finally {
      setLoading(false);
    }
  }, [koperasiRef, offset]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventaris"
        description="Stok tim — diperbarui otomatis saat setoran disetujui."
      />

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {loading ? (
        <LoadingBlock variant="table" rows={6} />
      ) : (
        <>
          <DataTable
            rows={rows}
            rowKey={(r) => r.inventaris_ref}
            emptyMessage="Belum ada data inventaris."
            columns={[
              {
                key: "produk",
                header: "Produk",
                render: (r) => r.nama_produk ?? r.produk_sample_id ?? "—",
              },
              {
                key: "stok",
                header: "Stok",
                className: "text-right tabular-nums font-medium",
                render: (r) =>
                  r.stok != null ? r.stok.toLocaleString("id-ID") : "—",
              },
              {
                key: "barcode",
                header: "Barcode",
                render: (r) => r.kode_barcode ?? "—",
              },
              {
                key: "source",
                header: "Sumber",
                render: (r) => r.source ?? "—",
              },
            ]}
          />
          {total > 0 && (
            <Pagination
              total={total}
              limit={PAGE_SIZE}
              offset={offset}
              onChange={setOffset}
            />
          )}
        </>
      )}
    </div>
  );
}
