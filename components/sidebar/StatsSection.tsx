import { DEMAND_COLOR, SUPPLY_COLOR } from "./shared";

interface StatsSectionProps {
  totalKoperasi: number;
  approvedPublic: number;
  publicKoperasiLoading: boolean;
  demandCount: number;
  supplyCount: number;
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
    <div className="rounded-xl border border-neutral-200/80 bg-white px-3 py-2 shadow-sm">
      <div className="flex items-center gap-1.5">
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{ background: accent }}
        />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
          {label}
        </span>
      </div>
      <div className="mt-0.5 text-2xl font-bold leading-none text-neutral-900">
        {value}
      </div>
      {sub && <div className="mt-1 text-[11px] text-neutral-400">{sub}</div>}
    </div>
  );
}

export default function StatsSection({
  totalKoperasi,
  approvedPublic,
  publicKoperasiLoading,
  demandCount,
  supplyCount,
}: StatsSectionProps) {
  return (
    <section className="grid grid-cols-3 gap-2">
      <StatTile
        label="Koperasi"
        value={totalKoperasi}
        sub={
          publicKoperasiLoading
            ? "memuat data resmi…"
            : `${approvedPublic} resmi terverifikasi`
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
    </section>
  );
}
