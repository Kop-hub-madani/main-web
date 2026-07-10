export const DEMAND_COLOR = "#e34948";
export const SUPPLY_COLOR = "#1baf7a";

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-400">
      {children}
    </h2>
  );
}
