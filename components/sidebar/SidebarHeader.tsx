export default function SidebarHeader() {
  return (
    <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-4 text-white">
      <div className="flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-lg">
          🗺️
        </span>
        <div>
          <h1 className="text-[15px] font-bold leading-tight">
            Peta Koperasi Desa
          </h1>
          <p className="text-xs text-emerald-100">
            Supply · Demand · Produk terverifikasi
          </p>
        </div>
      </div>
    </div>
  );
}
