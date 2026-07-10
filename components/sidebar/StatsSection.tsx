import { DEMAND_COLOR, SUPPLY_COLOR } from "./shared";

interface StatsSectionProps {
  totalKoperasi: number;
  approvedPublic: number;
  publicKoperasiLoading: boolean;
  demandCount: number;
  supplyCount: number;
  teratasiCount: number;
}

function StatTile({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: number;
  sub?: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-neutral-100 bg-white p-3.5 shadow-xs transition-all duration-200 hover:shadow-md hover:border-neutral-200/50 flex flex-col justify-between min-h-[96px]">
      <div className="flex items-center gap-2">
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0 shadow-xs"
          style={{ backgroundColor: accent }}
        />
        <span className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400">
          {label}
        </span>
      </div>
      <div className="mt-2.5">
        <div className="text-2xl font-extrabold tracking-tight leading-none text-neutral-900">
          {value}
        </div>
        {sub && (
          <div className="mt-1 text-[10px] leading-tight font-semibold text-neutral-400">
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

export default function StatsSection({
  totalKoperasi,
  approvedPublic,
  publicKoperasiLoading,
  demandCount,
  supplyCount,
  teratasiCount,
}: StatsSectionProps) {
  return (
    <section className="grid grid-cols-2 gap-2">
      <StatTile
        label="Koperasi"
        value={totalKoperasi}
        sub={
          publicKoperasiLoading
            ? "memuat data…"
            : `${approvedPublic} resmi`
        }
        accent="#2a78d6"
      />
      <StatTile
        label="Demand"
        value={demandCount}
        sub="laporan"
        accent={DEMAND_COLOR}
      />
      <StatTile
        label="Supply"
        value={supplyCount}
        sub="laporan"
        accent={SUPPLY_COLOR}
      />
      <StatTile
        label="Teratasi"
        value={teratasiCount}
        sub="laporan"
        accent="#3b82f6"
      />
    </section>
  );
}
