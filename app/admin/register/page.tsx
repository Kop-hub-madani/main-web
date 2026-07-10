"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { registerAdmin } from "@/lib/auth";

export default function AdminRegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [koperasiName, setKoperasiName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await registerAdmin({ name, email, password, koperasiName });
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Gagal mendaftar.");
      return;
    }
    router.replace("/admin");
  }

  const inputCls =
    "w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";

  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-800 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-4 text-center text-white">
          <div className="text-3xl">🏪</div>
          <h1 className="mt-1 text-xl font-bold">Daftar Admin Koperasi</h1>
          <p className="text-sm text-emerald-100">
            Kelola & verifikasi kiriman anggota koperasimu
          </p>
        </div>
        <form
          onSubmit={submit}
          className="space-y-3 rounded-2xl bg-white p-5 shadow-2xl"
        >
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-neutral-700">
              Nama lengkap
            </span>
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Budi Santoso"
              autoFocus
              required
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-neutral-700">
              Nama koperasi (opsional)
            </span>
            <input
              className={inputCls}
              value={koperasiName}
              onChange={(e) => setKoperasiName(e.target.value)}
              placeholder="Koperasi Tani Makmur Curug"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-neutral-700">Email</span>
            <input
              className={inputCls}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@koperasi.id"
              required
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-neutral-700">
              Password (min. 6 karakter)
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
            {busy ? "Memproses…" : "Daftar & Masuk"}
          </button>
          <p className="text-center text-xs text-neutral-500">
            Sudah punya akun?{" "}
            <Link
              href="/admin/login"
              className="font-semibold text-emerald-600 hover:underline"
            >
              Login
            </Link>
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
