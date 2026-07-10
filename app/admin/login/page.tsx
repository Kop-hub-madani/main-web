"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ApiError } from "@/lib/api/client";
import {
  clearSession,
  isOperator,
  login,
  sessionFromToken,
  setSession,
} from "@/lib/api/auth";

export default function AdminLoginPage() {
  const router = useRouter();
  const [nik, setNik] = useState("");
  const [password, setPassword] = useState("");
  const [koperasiRef, setKoperasiRef] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");

    try {
      const token = await login({
        nik: nik.trim(),
        password,
        koperasi_ref: koperasiRef.trim().toUpperCase(),
      });

      const session = sessionFromToken(token);
      setSession(session);

      const operator = await isOperator(session.koperasi_ref);
      if (!operator) {
        clearSession();
        setError(
          "Akun ini bukan pengurus atau karyawan koperasi. Hanya operator yang dapat mengakses dashboard admin."
        );
        return;
      }

      router.replace("/admin");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : "Gagal login. Periksa koneksi ke server API."
      );
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-800 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-4 text-center text-white">
          <div className="text-3xl">🏪</div>
          <h1 className="mt-1 text-xl font-bold">Admin Koperasi</h1>
          <p className="text-sm text-emerald-100">
            Verifikasi setoran anggota koperasi
          </p>
        </div>
        <form
          onSubmit={submit}
          className="space-y-3 rounded-2xl bg-white p-5 shadow-2xl"
        >
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-neutral-700">
              Kode koperasi
            </span>
            <input
              className={inputCls}
              value={koperasiRef}
              onChange={(e) => setKoperasiRef(e.target.value)}
              placeholder="KOP-XXXXXXXX"
              pattern="KOP-[A-Z0-9]+"
              autoFocus
              required
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-neutral-700">NIK</span>
            <input
              className={inputCls}
              value={nik}
              onChange={(e) => setNik(e.target.value)}
              placeholder="16 digit NIK"
              pattern="\d{16}"
              inputMode="numeric"
              required
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-neutral-700">
              Password
            </span>
            <input
              className={inputCls}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              required
            />
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:bg-neutral-300"
          >
            {busy ? "Memproses…" : "Masuk"}
          </button>
          <p className="text-center text-xs text-neutral-500">
            Akun operator harus terdaftar sebagai pengurus atau karyawan
            koperasi.
          </p>
        </form>
        <p className="mt-3 text-center text-xs text-emerald-100">
          <Link href="/" className="hover:underline">
            ← Kembali ke peta
          </Link>
        </p>
      </div>
    </div>
  );
}
