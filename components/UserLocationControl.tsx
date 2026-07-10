"use client";

import { useEffect, useRef, useState } from "react";
import type { UserLocation } from "@/lib/types";

interface UserLocationControlProps {
  /** Dipanggil tiap ada pembaruan posisi; null saat pelacakan dimatikan. */
  onLocation: (loc: UserLocation | null) => void;
  /** Dipanggil sekali di fix GPS pertama — dipakai untuk terbang ke posisi. */
  onFirstFix: (loc: UserLocation) => void;
}

/**
 * Tombol "Lokasi saya": melacak posisi pengguna lewat GPS browser
 * (navigator.geolocation.watchPosition). Klik lagi untuk berhenti.
 * Butuh izin lokasi dari browser; di laptop tanpa GPS, posisi diambil
 * dari Wi-Fi/IP sehingga akurasinya lebih kasar.
 */
export default function UserLocationControl({
  onLocation,
  onFirstFix,
}: UserLocationControlProps) {
  const [state, setState] = useState<"idle" | "locating" | "tracking">("idle");
  const [error, setError] = useState<string | null>(null);
  const watchId = useRef<number | null>(null);
  const gotFix = useRef(false);

  function stop() {
    if (watchId.current !== null) {
      navigator.geolocation.clearWatch(watchId.current);
      watchId.current = null;
    }
    setState("idle");
    onLocation(null);
  }

  function start() {
    if (!("geolocation" in navigator)) {
      setError("Browser ini tidak mendukung GPS / geolokasi.");
      return;
    }
    setError(null);
    gotFix.current = false;
    setState("locating");
    watchId.current = navigator.geolocation.watchPosition(
      (pos) => {
        const loc: UserLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          heading: pos.coords.heading,
          speed: pos.coords.speed,
          updatedAt: pos.timestamp,
        };
        setState("tracking");
        onLocation(loc);
        if (!gotFix.current) {
          gotFix.current = true;
          onFirstFix(loc);
        }
      },
      (err) => {
        setError(
          err.code === err.PERMISSION_DENIED
            ? "Izin lokasi ditolak. Aktifkan lewat ikon gembok di address bar."
            : "Gagal mendapatkan lokasi — coba lagi."
        );
        stop();
      },
      { enableHighAccuracy: true, maximumAge: 5_000, timeout: 15_000 }
    );
  }

  // Bersihkan watch saat komponen dilepas.
  useEffect(
    () => () => {
      if (watchId.current !== null) {
        navigator.geolocation.clearWatch(watchId.current);
      }
    },
    []
  );

  const active = state !== "idle";

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1.5">
      {error && (
        <div className="max-w-56 rounded-xl border border-red-200 bg-white/95 px-3 py-2 text-[11px] leading-snug text-red-600 shadow-lg backdrop-blur">
          {error}
        </div>
      )}
      <button
        onClick={active ? stop : start}
        title={active ? "Berhenti melacak lokasi" : "Tampilkan lokasi saya"}
        aria-label={active ? "Berhenti melacak lokasi" : "Tampilkan lokasi saya"}
        className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-lg backdrop-blur transition ${
          active
            ? "border-blue-300 bg-blue-50 text-blue-600"
            : "border-neutral-200/70 bg-white/95 text-neutral-600 hover:bg-neutral-50"
        }`}
      >
        {state === "locating" ? (
          <span className="animate-pulse text-base">📡</span>
        ) : (
          <span className="text-base">📍</span>
        )}
      </button>
    </div>
  );
}
