const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  "Pending Review": {
    label: "Menunggu",
    cls: "bg-amber-100 text-amber-700",
  },
  Approved: { label: "Disetujui", cls: "bg-emerald-100 text-emerald-700" },
  Rejected: { label: "Ditolak", cls: "bg-red-100 text-red-600" },
};

const AI_STATUS_MAP: Record<string, { label: string; cls: string }> = {
  match: { label: "Cocok", cls: "bg-emerald-100 text-emerald-700" },
  pending_review: {
    label: "Perlu review",
    cls: "bg-amber-100 text-amber-700",
  },
  mismatch: { label: "Tidak cocok", cls: "bg-red-100 text-red-600" },
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const key = status ?? "";
  const badge = STATUS_MAP[key] ?? {
    label: key || "—",
    cls: "bg-neutral-100 text-neutral-600",
  };
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
    >
      {badge.label}
    </span>
  );
}

export function AiStatusBadge({
  status,
}: {
  status: string | null | undefined;
}) {
  const key = status ?? "";
  const badge = AI_STATUS_MAP[key] ?? {
    label: key || "—",
    cls: "bg-neutral-100 text-neutral-600",
  };
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}
    >
      {badge.label}
    </span>
  );
}
