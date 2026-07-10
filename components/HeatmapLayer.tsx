"use client";

import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet.heat";

export interface HeatPoint {
  lat: number;
  lng: number;
  weight: number; // 0..1
}

interface HeatmapLayerProps {
  points: HeatPoint[];
  gradient: Record<number, string>;
}

export default function HeatmapLayer({ points, gradient }: HeatmapLayerProps) {
  const map = useMap();
  const layerRef = useRef<L.HeatLayer | null>(null);

  useEffect(() => {
    const layer = L.heatLayer(
      points.map((p) => [p.lat, p.lng, p.weight] as L.HeatLatLngTuple),
      // maxZoom rendah = titik sudah berintensitas penuh saat zoom biasa
      { radius: 50, blur: 35, max: 1, maxZoom: 13, minOpacity: 0.3, gradient }
    );
    layer.addTo(map);
    layerRef.current = layer;
    return () => {
      layer.remove();
      layerRef.current = null;
    };
  }, [map, points, gradient]);

  return null;
}
