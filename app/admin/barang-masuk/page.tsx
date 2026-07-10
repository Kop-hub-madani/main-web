"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { listBarangMasuk } from "@/lib/api/koperasi";
import type { BarangMasukProduk } from "@/lib/api/types";
import { formatDate, parseKeterangan } from "@/lib/api/utils";
import { DataTable } from "@/components/admin/DataTable";
import { LoadingBlock } from "@/components/admin/LoadingBlock";
import { PageHeader } from "@/components/admin/PageHeader";
import { Pagination } from "@/components/admin/Pagination";
import { StatusBadge } from "@/components/admin/StatusBadge";

const PAGE_SIZE = 50;

export default function BarangMasukPage() {
  const [koperasiRef, setKoperasiRef] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramRef = params.get("ref_kopdes");
    const sessionRef = getSession()?.koperasi_ref ?? "";
    setKoperasiRef(paramRef || sessionRef);
  }, []);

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
    <div className="space-y-6">
      <PageHeader
        title="Riwayat barang masuk"
        description="Semua setoran dan barang masuk dari sumber tim."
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
                className: "text-right tabular-nums font-medium",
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
  );
}
