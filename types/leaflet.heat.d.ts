import type { Layer } from "leaflet";

declare module "leaflet.heat" {
  // side-effect module: attaches L.heatLayer
}

declare module "leaflet" {
  export type HeatLatLngTuple = [number, number, number];

  export interface HeatMapOptions {
    minOpacity?: number;
    maxZoom?: number;
    max?: number;
    radius?: number;
    blur?: number;
    gradient?: Record<number, string>;
  }

  export interface HeatLayer extends Layer {
    setLatLngs(latlngs: HeatLatLngTuple[]): HeatLayer;
    setOptions(options: HeatMapOptions): HeatLayer;
    redraw(): HeatLayer;
  }

  export function heatLayer(
    latlngs: HeatLatLngTuple[],
    options?: HeatMapOptions
  ): HeatLayer;
}
