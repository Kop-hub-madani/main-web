"use client";

import type { Koperasi } from "@/lib/types";

export default function KoperasiPopup({
  k,
  onDelete,
  onOpenShipments,
}: {
  k: Koperasi;
  onDelete: () => void;
  onOpenShipments?: (fromId?: string) => void;
}) {
  return (
    <div className="min-w-52 text-[13px] leading-snug">
      <div className="flex items-center gap-1.5 font-semibold text-sm">
        <span>{k.name}</span>
        {k.verified ? (
          <span className="rounded-full bg-emerald-100 px-1.5 py-px text-[11px] font-medium text-emerald-700">
            ✓ Terverifikasi
          </span>
        ) : (
          <span className="rounded-full bg-amber-100 px-1.5 py-px text-[11px] font-medium text-amber-700">
            Belum verifikasi
          </span>
        )}
      </div>
      <div className="mt-1 text-neutral-600">Kategori: {k.category}</div>
      {k.products.length > 0 && (
        <div className="mt-1">
          <div className="font-medium text-neutral-800">Produk desa:</div>
          <ul className="ml-4 list-disc text-neutral-600">
            {k.products.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {k.phone && <div className="mt-1 text-neutral-600">📞 {k.phone}</div>}
      {k.notes && <div className="mt-1 italic text-neutral-500">{k.notes}</div>}
      
      <div className="mt-3 flex gap-2">
        {onOpenShipments && (
          <button
            onClick={() => onOpenShipments(k.id)}
            className="flex-1 rounded-xl bg-orange-500 py-1.5 text-xs font-bold text-white shadow-md shadow-orange-500/10 hover:bg-orange-600 transition cursor-pointer"
          >
            🚚 Kirim Barang
          </button>
        )}
        <button
          onClick={onDelete}
          className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 hover:border-red-300 transition cursor-pointer"
        >
          Hapus
        </button>
      </div>
    </div>
  );
}
