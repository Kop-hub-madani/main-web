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

function getPostLoginPath(): string {
  if (typeof window === "undefined") return "/admin";
  const next = new URLSearchParams(window.location.search).get("next");
  if (next && next.startsWith("/admin") && next !== "/admin/login") {
    return next;
  }
  return "/admin";
}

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

      router.replace(getPostLoginPath());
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
    "w-full min-h-11 rounded-lg border border-admin-border bg-white px-3.5 py-2.5 text-sm text-admin-ink outline-none transition focus:border-admin-accent focus:ring-2 focus:ring-admin-accent-subtle";

  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center bg-admin-sidebar px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-md border border-neutral-200/50 p-1 overflow-hidden">
            <img src="/logo.png" className="h-full w-full object-contain" alt="Koperasi Logo" />
          </span>
          <h1 className="mt-4 text-xl font-semibold tracking-tight">
            Admin Koperasi
          </h1>
          <p className="mt-1 text-sm text-admin-sidebar-muted">
            Verifikasi setoran anggota koperasi
          </p>
        </div>

        <form
          onSubmit={submit}
          className="space-y-4 rounded-2xl border border-admin-border bg-admin-surface p-6 shadow-xl"
        >
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-admin-ink">
              Kode koperasi
            </span>
            <input
              className={inputCls}
              value={koperasiRef}
              onChange={(e) => setKoperasiRef(e.target.value)}
              placeholder="KOP-XXXXXXXX"
              pattern="KOP-[A-Z0-9]+"
              autoComplete="organization"
              autoFocus
              required
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-admin-ink">
              NIK
            </span>
            <input
              className={inputCls}
              value={nik}
              onChange={(e) => setNik(e.target.value)}
              placeholder="16 digit NIK"
              pattern="\d{16}"
              inputMode="numeric"
              autoComplete="username"
              required
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-admin-ink">
              Password
            </span>
            <input
              className={inputCls}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••"
              autoComplete="current-password"
              required
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-11 cursor-pointer rounded-lg bg-admin-accent px-4 py-2.5 text-sm font-semibold text-white transition duration-200 hover:bg-admin-accent-hover disabled:cursor-not-allowed disabled:bg-neutral-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
          >
            {busy ? "Memproses…" : "Masuk"}
          </button>

          <p className="text-center text-xs leading-relaxed text-admin-muted">
            Akun operator harus terdaftar sebagai pengurus atau karyawan
            koperasi.
          </p>
        </form>

        <p className="mt-4 text-center text-sm text-admin-sidebar-muted">
          <Link
            href="/"
            className="underline-offset-2 transition hover:text-white hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
          >
            Kembali ke peta
          </Link>
        </p>
      </div>
    </div>
  );
}
