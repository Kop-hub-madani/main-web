"use client";

interface SidebarFooterProps {
  onReset: () => void;
}

export default function SidebarFooter({ onReset }: SidebarFooterProps) {
  return (
    <div className="flex items-center justify-between border-t border-neutral-200/70 px-4 py-2.5">
      <button
        onClick={onReset}
        className="text-[11px] font-medium text-neutral-400 underline-offset-2 transition hover:text-red-600 hover:underline"
      >
        ↺ Reset data lokal
      </button>
      <a
        href="/admin"
        className="rounded-full bg-neutral-900 px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-neutral-700"
      >
        👤 Admin Koperasi
      </a>
    </div>
  );
}
