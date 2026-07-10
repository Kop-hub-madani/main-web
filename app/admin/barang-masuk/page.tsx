"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { listBarangMasuk } from "@/lib/api/koperasi";
import type { BarangMasukProduk } from "@/lib/api/types";
import { formatDate, parseKeterangan } from "@/lib/api/utils";
import { DataTable } from "@/components/admin/DataTable";
import { Pagination } from "@/components/admin/Pagination";
import { StatusBadge } from "@/components/admin/StatusBadge";

const PAGE_SIZE = 50;

export default function BarangMasukPage() {
  const session = getSession();
  const koperasiRef = session?.koperasi_ref ?? "";

  const [rows, setRows] = useState<BarangMasukProduk[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!koperasiRef) return;
    setLoading(true);
    setError("");
    try {
      const res = await listBarangMasuk(koperasiRef, "team", PAGE_SIZE, offset);
      setRows(res.items);
      setTotal(res.total);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : "Gagal memuat riwayat barang masuk."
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
      <h2 className="text-sm font-bold text-neutral-800">
        📋 Riwayat barang masuk
      </h2>
      <p className="mt-0.5 text-xs text-neutral-500">
        Semua setoran dan barang masuk dari sumber tim.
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
              rowKey={(r) => r.barang_masuk_ref}
              emptyMessage="Belum ada riwayat barang masuk."
              columns={[
                {
                  key: "produk",
                  header: "Produk",
                  render: (r) => r.nama_produk ?? r.nama_tampilan ?? "—",
                },
                {
                  key: "anggota",
                  header: "Anggota",
                  render: (r) => {
                    const k = parseKeterangan(r.keterangan);
                    return String(k.anggota_nama ?? k.anggota_ref ?? "—");
                  },
                },
                {
                  key: "jumlah",
                  header: "Jumlah",
                  className: "text-right tabular-nums",
                  render: (r) =>
                    r.jumlah_masuk != null
                      ? r.jumlah_masuk.toLocaleString("id-ID")
                      : "—",
                },
                {
                  key: "status",
                  header: "Status",
                  render: (r) => <StatusBadge status={r.status} />,
                },
                {
                  key: "tanggal",
                  header: "Tanggal",
                  render: (r) => formatDate(r.tanggal_masuk),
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
