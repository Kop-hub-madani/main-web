import Link from "next/link";

interface StatCardProps {
  label: string;
  value: string | number;
  href: string;
  tone?: "default" | "warning" | "success" | "danger" | "info";
}

const TONE_STYLES = {
  default: "text-admin-ink",
  warning: "text-amber-700",
  success: "text-emerald-700",
  danger: "text-red-600",
  info: "text-sky-700",
} as const;

export function StatCard({
  label,
  value,
  href,
  tone = "default",
}: StatCardProps) {
  return (
    <Link
      href={href}
      className="group block rounded-xl border border-admin-border bg-admin-surface p-4 transition duration-200 hover:border-admin-accent/40 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
    >
      <p className="text-sm text-admin-muted">{label}</p>
      <p
        className={`mt-1 text-2xl font-semibold tabular-nums tracking-tight ${TONE_STYLES[tone]}`}
      >
        {value}
      </p>
    </Link>
  );
}
