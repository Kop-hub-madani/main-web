"use client";

import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api/client";
import { getSession } from "@/lib/api/auth";
import { getProfil } from "@/lib/api/koperasi";
import type { ProfilKoperasi } from "@/lib/api/types";
import { formatDate } from "@/lib/api/utils";
import { LoadingBlock } from "@/components/admin/LoadingBlock";
import { PageHeader } from "@/components/admin/PageHeader";

function Field({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div className="rounded-lg border border-admin-border bg-admin-bg/50 px-4 py-3">
      <dt className="text-xs font-medium text-admin-muted">{label}</dt>
      <dd className="mt-1 text-sm text-admin-ink">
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
      <div className="space-y-6">
        <PageHeader title="Profil koperasi" />
        <LoadingBlock variant="text" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader title="Profil koperasi" />
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      </div>
    );
  }

  if (!profil) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profil koperasi"
        description={profil.nama_koperasi ?? profil.koperasi_ref}
      />

      <dl className="grid gap-3 sm:grid-cols-2">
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
        <div className="rounded-xl border border-admin-border bg-admin-surface p-5">
          <h2 className="text-sm font-semibold text-admin-ink">
            Tentang koperasi
          </h2>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-admin-ink">
            {profil.tentang_koperasi}
          </p>
        </div>
      )}
    </div>
  );
}
