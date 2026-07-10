interface LoadingBlockProps {
  rows?: number;
  variant?: "table" | "cards" | "text";
}

export function LoadingBlock({
  rows = 4,
  variant = "text",
}: LoadingBlockProps) {
  if (variant === "table") {
    return (
      <div className="space-y-2" aria-hidden>
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-10 animate-pulse rounded-lg bg-admin-muted/15"
          />
        ))}
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div className="space-y-3" aria-hidden>
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border border-admin-border bg-admin-muted/10"
          />
        ))}
      </div>
    );
  }

  return (
    <p className="py-8 text-center text-sm text-admin-muted" role="status">
      Memuat…
    </p>
  );
}
