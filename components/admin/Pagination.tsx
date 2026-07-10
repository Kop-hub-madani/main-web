import { IconChevronLeft, IconChevronRight } from "./icons";

interface PaginationProps {
  total: number;
  limit: number;
  offset: number;
  onChange: (offset: number) => void;
}

export function Pagination({ total, limit, offset, onChange }: PaginationProps) {
  const page = Math.floor(offset / limit) + 1;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const from = total === 0 ? 0 : offset + 1;
  const to = Math.min(offset + limit, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-admin-border pt-4">
      <p className="text-sm text-admin-muted">
        Menampilkan {from}–{to} dari {total}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={offset === 0}
          onClick={() => onChange(Math.max(0, offset - limit))}
          aria-label="Halaman sebelumnya"
          className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-admin-border bg-admin-surface px-3 py-1.5 text-sm font-medium text-admin-ink transition duration-200 hover:bg-admin-bg disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
        >
          <IconChevronLeft />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>
        <span className="min-w-[4.5rem] text-center text-sm tabular-nums text-admin-muted">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          disabled={offset + limit >= total}
          onClick={() => onChange(offset + limit)}
          aria-label="Halaman berikutnya"
          className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg border border-admin-border bg-admin-surface px-3 py-1.5 text-sm font-medium text-admin-ink transition duration-200 hover:bg-admin-bg disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-admin-accent"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <IconChevronRight />
        </button>
      </div>
    </div>
  );
}
