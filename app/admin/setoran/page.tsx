"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { listPending } from "@/lib/api/setoran";
import type { PendingSetoranItem } from "@/lib/api/types";
import { LoadingBlock } from "@/components/admin/LoadingBlock";
import { PageHeader } from "@/components/admin/PageHeader";
import { Pagination } from "@/components/admin/Pagination";
import { SetoranCard } from "@/components/admin/SetoranCard";

const PAGE_SIZE = 20;

export default function SetoranPage() {
  const [koperasiRef, setKoperasiRef] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramRef = params.get("ref_kopdes");
    const sessionRef = getSession()?.koperasi_ref ?? "";
    setKoperasiRef(paramRef || sessionRef);
  }, []);

  const [items, setItems] = useState<PendingSetoranItem[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const load = useCallback(async () => {
    if (!koperasiRef) return;
    setLoading(true);
    setBanner(null);
    try {
      const res = await listPending(koperasiRef, PAGE_SIZE, offset);
      setItems(res.items);
      setTotal(res.total);
    } catch (err) {
      setBanner({
        type: "error",
        text:
          err instanceof ApiError
            ? err.detail
            : "Gagal memuat antrian setoran.",
      });
    } finally {
      setLoading(false);
    }
  }, [koperasiRef, offset]);

  useEffect(() => {
    load();
  }, [load]);

  function handleUpdated(message: string) {
    setBanner({ type: "success", text: message });
    load();
  }

  function handleError(message: string) {
    setBanner({ type: "error", text: message });
    if (message.includes("sudah")) load();
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Setoran"
        description="Verifikasi setoran anggota yang menunggu persetujuan."
        action={
          total > 0 ? (
            <span className="inline-flex items-center rounded-md bg-amber-50 px-2.5 py-1 text-sm font-medium text-amber-800">
              {total} menunggu
            </span>
          ) : null
        }
      />

      {banner && (
        <p
          role="status"
          className={`rounded-lg px-4 py-3 text-sm font-medium ${
            banner.type === "success"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-red-50 text-red-700"
          }`}
        >
          {banner.text}
        </p>
      )}

      <section className="space-y-3">
        {loading && <LoadingBlock variant="cards" rows={3} />}
        {!loading && items.length === 0 && (
          <div className="rounded-xl border border-dashed border-admin-border px-4 py-12 text-center">
            <p className="text-sm font-medium text-admin-ink">
              Tidak ada setoran yang menunggu
            </p>
            <p className="mt-1 text-sm text-admin-muted">
              Setoran baru dari anggota akan muncul di sini.
            </p>
          </div>
        )}
        {!loading &&
          items.map((item) => (
            <SetoranCard
              key={item.barang_masuk_ref}
              item={item}
              koperasiRef={koperasiRef}
              onUpdated={handleUpdated}
              onError={handleError}
            />
          ))}
      </section>

      {!loading && total > 0 && (
        <Pagination
          total={total}
          limit={PAGE_SIZE}
          offset={offset}
          onChange={setOffset}
        />
      )}
    </div>
  );
}
