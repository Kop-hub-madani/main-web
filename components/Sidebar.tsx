"use client";

import type { AppData, EntityKind } from "@/lib/types";
import type { DemandMatch } from "@/lib/geo";
import type { PublicKoperasiMarker } from "@/lib/api/koperasi";
import type { HeatMode, LayerToggles, FocusTarget } from "./MapView";
import SidebarHeader from "./sidebar/SidebarHeader";
import AddToMapSection from "./sidebar/AddToMapSection";
import StatsSection from "./sidebar/StatsSection";
import DemandSupplyChart from "./sidebar/DemandSupplyChart";
import MapLayersSection from "./sidebar/MapLayersSection";
import MatchList from "./sidebar/MatchList";
import SidebarFooter from "./sidebar/SidebarFooter";

interface SidebarProps {
  data: AppData;
  matches: DemandMatch[];
  publicKoperasi: PublicKoperasiMarker[];
  publicKoperasiLoading: boolean;
  layers: LayerToggles;
  heatMode: HeatMode;
  addMode: EntityKind | null;
  showShipments: boolean;
  teratasiCount: number;
  onToggleLayer: (key: keyof LayerToggles) => void;
  onHeatMode: (mode: HeatMode) => void;
  onAddMode: (kind: EntityKind | null) => void;
  onFocus: (target: FocusTarget) => void;
  onReset: () => void;
  onToggleShipments: () => void;
  onClose?: () => void;
}

export default function Sidebar({
  data,
  matches,
  publicKoperasi,
  publicKoperasiLoading,
  layers,
  heatMode,
  addMode,
  showShipments,
  teratasiCount,
  onToggleLayer,
  onHeatMode,
  onAddMode,
  onFocus,
  onReset,
  onToggleShipments,
  onClose,
}: SidebarProps) {
  const demands = data.feedback.filter((f) => f.kind === "demand");
  const supplies = data.feedback.filter((f) => f.kind === "supply");
  const approvedPublic = publicKoperasi.filter(
    (k) => k.status === "Approved"
  ).length;

  return (
    <aside className="pointer-events-auto flex max-h-[calc(100dvh-4rem)] w-full md:w-[350px] md:max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-2xl border border-neutral-200/70 bg-white/95 shadow-2xl backdrop-blur-md">
      <SidebarHeader
        showShipments={showShipments}
        onToggleShipments={onToggleShipments}
        onClose={onClose}
      />

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        <AddToMapSection addMode={addMode} onAddMode={onAddMode} />

        <StatsSection
          totalKoperasi={data.koperasi.length + publicKoperasi.length}
          approvedPublic={approvedPublic}
          publicKoperasiLoading={publicKoperasiLoading}
          demandCount={demands.length}
          supplyCount={supplies.length}
          teratasiCount={teratasiCount}
        />

        <DemandSupplyChart demands={demands} supplies={supplies} />

        <MapLayersSection
          layers={layers}
          heatMode={heatMode}
          onToggleLayer={onToggleLayer}
          onHeatMode={onHeatMode}
        />

        <MatchList matches={matches} onFocus={onFocus} />
      </div>

      <SidebarFooter onReset={onReset} />
    </aside>
  );
}
