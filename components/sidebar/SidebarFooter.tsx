"use client";

interface SidebarFooterProps {
  onReset: () => void;
}

export default function SidebarFooter({ onReset }: SidebarFooterProps) {
  return (
    <div className="flex items-center justify-between border-t border-neutral-200/70 bg-neutral-50/50 px-6 py-4 pb-6">
      <button
        onClick={onReset}
        className="flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-xs font-bold text-neutral-500 hover:text-red-600 hover:border-red-200 active:scale-95 transition cursor-pointer"
      >
        ↺ Reset
      </button>
      <a
        href="/admin"
        className="flex items-center gap-1.5 rounded-xl bg-neutral-900 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-neutral-800 active:scale-95 transition cursor-pointer"
      >
        👤 Admin Koperasi
      </a>
    </div>
  );
}
