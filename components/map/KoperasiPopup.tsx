"use client";

import type { Koperasi } from "@/lib/types";

export default function KoperasiPopup({
  k,
  onDelete,
}: {
  k: Koperasi;
  onDelete: () => void;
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
          <div className="font-medium">Produk desa:</div>
          <ul className="ml-4 list-disc">
            {k.products.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}
      {k.phone && <div className="mt-1 text-neutral-600">📞 {k.phone}</div>}
      {k.notes && <div className="mt-1 italic text-neutral-500">{k.notes}</div>}
      <button
        onClick={onDelete}
        className="mt-2 rounded border border-red-200 px-2 py-0.5 text-[11px] text-red-600 hover:bg-red-50"
      >
        Hapus
      </button>
    </div>
  );
}
