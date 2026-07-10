"use client";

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
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          onConfirm(String(fd.get("alasan") ?? "").trim());
        }}
      >
        <h3 className="text-sm font-bold text-neutral-800">Tolak setoran</h3>
        <p className="mt-1 text-xs text-neutral-500">
          Berikan alasan penolakan (opsional).
        </p>
        <textarea
          name="alasan"
          rows={3}
          placeholder="Contoh: Foto tidak jelas, jumlah tidak sesuai…"
          className="mt-3 w-full rounded-xl border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-600 hover:bg-neutral-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? "Memproses…" : "Tolak setoran"}
          </button>
        </div>
      </form>
    </div>
  );
}
