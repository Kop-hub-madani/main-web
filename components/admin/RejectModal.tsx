"use client";

import { useEffect, useRef } from "react";
import { IconX } from "./icons";

interface RejectModalProps {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onConfirm: (alasan: string) => void;
}

export function RejectModal({
  open,
  busy,
  onClose,
  onConfirm,
}: RejectModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="fixed inset-0 z-50 m-0 h-dvh max-h-none w-full max-w-none border-0 bg-transparent p-4 backdrop:bg-black/50 open:flex open:items-center open:justify-center"
    >
      <form
        className="w-full max-w-md rounded-2xl border border-admin-border bg-admin-surface p-5 shadow-xl"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          onConfirm(String(fd.get("alasan") ?? "").trim());
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-admin-ink">
              Tolak setoran
            </h3>
            <p className="mt-1 text-sm text-admin-muted">
              Berikan alasan penolakan (opsional).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-admin-muted transition hover:bg-admin-bg hover:text-admin-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
          >
            <IconX />
          </button>
        </div>
        <label className="mt-4 block">
          <span className="sr-only">Alasan penolakan</span>
          <textarea
            name="alasan"
            rows={3}
            placeholder="Contoh: Foto tidak jelas, jumlah tidak sesuai…"
            className="w-full rounded-lg border border-admin-border px-3 py-2.5 text-sm text-admin-ink outline-none transition focus:border-admin-accent focus:ring-2 focus:ring-admin-accent-subtle"
          />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="min-h-9 cursor-pointer rounded-lg border border-admin-border px-4 py-2 text-sm font-medium text-admin-ink transition hover:bg-admin-bg disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy}
            className="min-h-9 cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
          >
            {busy ? "Memproses…" : "Tolak setoran"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
