"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { listInventaris } from "@/lib/api/koperasi";
import type { InventarisProduk } from "@/lib/api/types";
import { DataTable } from "@/components/admin/DataTable";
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
    <section className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-neutral-800">📦 Inventaris produk</h2>
      <p className="mt-0.5 text-xs text-neutral-500">
        Stok tim (sumber: team) — diperbarui saat setoran disetujui.
      </p>

      {error && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      <div className="mt-3">
        {loading ? (
          <p className="py-8 text-center text-sm text-neutral-400">Memuat…</p>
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
                  className: "text-right tabular-nums",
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
    </section>
  );
}
