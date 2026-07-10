"use client";

import { useState } from "react";
import type { Category, EntityKind, FeedbackPoint, Koperasi } from "@/lib/types";
import { CATEGORIES } from "@/lib/types";
import { newId } from "@/lib/store";

interface AddModalProps {
  kind: EntityKind;
  lat: number;
  lng: number;
  onSubmitKoperasi: (k: Koperasi) => void;
  onSubmitFeedback: (f: FeedbackPoint) => void;
  onClose: () => void;
}

const KIND_LABEL: Record<EntityKind, string> = {
  koperasi: "🏪 Tambah Koperasi",
  demand: "🔴 Tambah Demand (butuh sesuatu)",
  supply: "🟢 Tambah Supply (punya pasokan)",
};

export default function AddModal({
  kind,
  lat,
  lng,
  onSubmitKoperasi,
  onSubmitFeedback,
  onClose,
}: AddModalProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<Category>(CATEGORIES[0]);
  const [products, setProducts] = useState("");
  const [phone, setPhone] = useState("");
  const [qty, setQty] = useState("");
  const [unit, setUnit] = useState("kg/bulan");
  const [contributor, setContributor] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setError(
        kind === "koperasi" ? "Nama koperasi wajib diisi." : "Nama barang/kebutuhan wajib diisi."
      );
      return;
    }
    if (kind === "koperasi") {
      onSubmitKoperasi({
        id: newId(),
        kind: "koperasi",
        name: name.trim(),
        lat,
        lng,
        category,
        products: products
          .split(",")
          .map((p) => p.trim())
          .filter(Boolean),
        verified: false,
        phone: phone.trim() || undefined,
        notes: notes.trim() || undefined,
        createdAt: Date.now(),
      });
    } else {
      const qtyNum = Number(qty);
      if (!qty || Number.isNaN(qtyNum) || qtyNum <= 0) {
        setError("Jumlah harus berupa angka lebih dari 0.");
        return;
      }

      onSubmitFeedback({
        id: newId(),
        kind,
        item: name.trim(),
        lat,
        lng,
        category,
        qty: qtyNum,
        unit: unit.trim() || "unit",
        contributor: contributor.trim() || undefined,
        notes: notes.trim() || undefined,
        status: "pending", // menunggu verifikasi admin koperasi
        createdAt: Date.now(),
      });
    }
  }

  const inputCls =
    "w-full rounded-xl border border-neutral-200 bg-neutral-50/50 px-3.5 py-2.5 text-sm text-neutral-800 transition-all duration-200 outline-none hover:border-neutral-300 focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10";

  return (
    <div className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-neutral-100"
      >
        <div className="flex items-start justify-between">
          <h2 className="text-base font-semibold text-neutral-900">
            {KIND_LABEL[kind]}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700 transition"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>
        <p className="mt-1 text-xs text-neutral-400 font-mono">
          Lokasi: {lat.toFixed(5)}, {lng.toFixed(5)}
        </p>

        <div className="mt-4 space-y-4">
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-neutral-700">
              {kind === "koperasi" ? "Nama koperasi" : "Barang / kebutuhan"}
            </span>
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                kind === "koperasi" ? "Koperasi Maju Bersama" : "cth: Beras medium 5kg"
              }
              autoFocus
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-neutral-700">Kategori</span>
            <select
              className={inputCls}
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>

          {kind === "koperasi" ? (
            <>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-neutral-700">
                  Produk desa (pisahkan dengan koma)
                </span>
                <input
                  className={inputCls}
                  value={products}
                  onChange={(e) => setProducts(e.target.value)}
                  placeholder="Beras organik, Sayur segar"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-neutral-700">
                  No. telepon (opsional)
                </span>
                <input
                  className={inputCls}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xx-xxxx-xxxx"
                />
              </label>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium text-neutral-700">Jumlah</span>
                  <input
                    className={inputCls}
                    value={qty}
                    onChange={(e) => setQty(e.target.value)}
                    inputMode="numeric"
                    placeholder="100"
                  />
                </label>
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium text-neutral-700">Satuan</span>
                  <input
                    className={inputCls}
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="kg/bulan"
                  />
                </label>
              </div>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-neutral-700">
                  Nama / kelompok (opsional)
                </span>
                <input
                  className={inputCls}
                  value={contributor}
                  onChange={(e) => setContributor(e.target.value)}
                  placeholder="Warga RW 03"
                />
              </label>
            </>
          )}

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-neutral-700">
              Catatan (opsional)
            </span>
            <textarea
              className={`${inputCls} resize-none`}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
        </div>

        {error && (
          <div className="mt-3.5 rounded-xl bg-red-50 border border-red-100 p-3 text-xs text-red-600 font-medium">
            ⚠️ {error}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-neutral-200 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 hover:border-neutral-300 transition"
          >
            Batal
          </button>
          <button
            type="submit"
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 transition shadow-lg shadow-emerald-600/15"
          >
            Simpan
          </button>
        </div>
      </form>
    </div>
  );
}
