"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { getProfil } from "@/lib/api/koperasi";
import type { ProfilKoperasi } from "@/lib/api/types";
import { formatDate } from "@/lib/api/utils";

function Field({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div>
      <dt className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-neutral-800">
        {value != null && value !== "" ? String(value) : "—"}
      </dd>
    </div>
  );
}

export default function ProfilPage() {
  const session = getSession();
  const koperasiRef = session?.koperasi_ref ?? "";

  const [profil, setProfil] = useState<ProfilKoperasi | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!koperasiRef) return;
    setLoading(true);
    getProfil(koperasiRef)
      .then(setProfil)
      .catch((err) =>
        setError(
          err instanceof ApiError ? err.detail : "Gagal memuat profil koperasi."
        )
      )
      .finally(() => setLoading(false));
  }, [koperasiRef]);

  if (loading) {
    return (
      <p className="py-8 text-center text-sm text-neutral-400">Memuat…</p>
    );
  }

  if (error) {
    return (
      <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
        {error}
      </p>
    );
  }

  if (!profil) return null;

  return (
    <section className="rounded-2xl border border-neutral-200/80 bg-white p-4 shadow-sm">
      <h2 className="text-sm font-bold text-neutral-800">🏪 Profil koperasi</h2>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Kode koperasi" value={profil.koperasi_ref} />
        <Field label="Nama koperasi" value={profil.nama_koperasi} />
        <Field label="Status registrasi" value={profil.status_registrasi} />
        <Field label="Bentuk koperasi" value={profil.bentuk_koperasi} />
        <Field label="Kategori usaha" value={profil.kategori_usaha} />
        <Field label="NIK koperasi" value={profil.nik_koperasi} />
        <Field label="Alamat" value={profil.alamat_lengkap} />
        <Field label="Kode pos" value={profil.kode_pos} />
        <Field label="Koordinat" value={profil.koordinat_dibulatkan} />
        <Field
          label="Modal awal"
          value={
            profil.modal_awal != null
              ? profil.modal_awal.toLocaleString("id-ID")
              : null
          }
        />
        <Field label="Pola pengelolaan" value={profil.pola_pengelolaan} />
        <Field label="Sumber persetujuan" value={profil.sumber_persetujuan} />
        <Field label="Dibuat" value={formatDate(profil.dibuat_pada)} />
        <Field label="Diperbarui" value={formatDate(profil.diperbarui_pada)} />
      </dl>
      {profil.tentang_koperasi && (
        <div className="mt-4 rounded-xl bg-neutral-50 px-3 py-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
            Tentang koperasi
          </p>
          <p className="mt-1 text-sm text-neutral-700">
            {profil.tentang_koperasi}
          </p>
        </div>
      )}
    </section>
  );
}
