const STATUS_MAP: Record<
  string,
  { label: string; dot: string; bg: string; text: string }
> = {
  "Pending Review": {
    label: "Menunggu",
    dot: "bg-amber-500",
    bg: "bg-amber-50",
    text: "text-amber-800",
  },
  Approved: {
    label: "Disetujui",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
  },
  Rejected: {
    label: "Ditolak",
    dot: "bg-red-500",
    bg: "bg-red-50",
    text: "text-red-700",
  },
};

const AI_STATUS_MAP: Record<
  string,
  { label: string; dot: string; bg: string; text: string }
> = {
  match: {
    label: "Cocok",
    dot: "bg-emerald-500",
    bg: "bg-emerald-50",
    text: "text-emerald-800",
  },
  pending_review: {
    label: "Perlu review",
    dot: "bg-amber-500",
    bg: "bg-amber-50",
    text: "text-amber-800",
  },
  mismatch: {
    label: "Tidak cocok",
    dot: "bg-red-500",
    bg: "bg-red-50",
    text: "text-red-700",
  },
};

function Badge({
  label,
  dot,
  bg,
  text,
}: {
  label: string;
  dot: string;
  bg: string;
  text: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${bg} ${text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden />
      {label}
    </span>
  );
}

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const key = status ?? "";
  const badge = STATUS_MAP[key] ?? {
    label: key || "—",
    dot: "bg-neutral-400",
    bg: "bg-neutral-100",
    text: "text-neutral-600",
  };
  return <Badge {...badge} />;
}

export function AiStatusBadge({
  status,
}: {
  status: string | null | undefined;
}) {
  const key = status ?? "";
  const badge = AI_STATUS_MAP[key] ?? {
    label: key || "—",
    dot: "bg-neutral-400",
    bg: "bg-neutral-100",
    text: "text-neutral-600",
  };
  return <Badge {...badge} />;
}
