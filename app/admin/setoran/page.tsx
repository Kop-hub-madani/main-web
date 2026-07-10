"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { listPending } from "@/lib/api/setoran";
import type { PendingSetoranItem } from "@/lib/api/types";
import { SetoranCard } from "@/components/admin/SetoranCard";
import { Pagination } from "@/components/admin/Pagination";

const PAGE_SIZE = 20;

export default function SetoranPage() {
  const session = getSession();
  const koperasiRef = session?.koperasi_ref ?? "";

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
    <div className="space-y-4">
      <section className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-neutral-800">
            📥 Antrian setoran menunggu verifikasi
          </h2>
          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
            {total} menunggu
          </span>
        </div>

        {banner && (
          <p
            className={`mt-3 rounded-lg px-3 py-2 text-xs font-medium ${
              banner.type === "success"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-red-50 text-red-700"
            }`}
          >
            {banner.text}
          </p>
        )}

        <div className="mt-3 space-y-2">
          {loading && (
            <p className="py-8 text-center text-sm text-neutral-400">
              Memuat…
            </p>
          )}
          {!loading && items.length === 0 && (
            <p className="py-8 text-center text-sm text-neutral-400">
              🎉 Tidak ada setoran yang menunggu verifikasi.
            </p>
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
        </div>

        {!loading && total > 0 && (
          <Pagination
            total={total}
            limit={PAGE_SIZE}
            offset={offset}
            onChange={setOffset}
          />
        )}
      </section>
    </div>
  );
}
