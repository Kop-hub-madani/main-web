import L from "leaflet";

export const DEMAND_COLOR = "#e34948";
export const SUPPLY_COLOR = "#1baf7a";

/**
 * Nada warna marker koperasi berdasarkan kecukupan pasokan:
 * "default" hijau/biru, "mendekati" oranye, "defisit" merah (butuh pasokan).
 */
export type KopMarkerTone = "default" | "mendekati" | "defisit";

/** Marker koperasi — dipakai untuk koperasi lokal maupun koperasi resmi (API). */
export function koperasiIcon(verified: boolean, tone: KopMarkerTone = "default") {
  const toneClass =
    tone === "defisit"
      ? " kop-deficit"
      : tone === "mendekati"
        ? " kop-warning"
        : "";
  const badge =
    tone !== "default"
      ? '<span class="kop-badge kop-badge-alert">!</span>'
      : verified
        ? '<span class="kop-badge">✓</span>'
        : "";
  return L.divIcon({
    className: "",
    html: `<div class="kop-marker${verified ? " kop-verified" : ""}${toneClass}">🏪${badge}</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    popupAnchor: [0, -20],
  });
}

/** Marker demand yang sudah terpenuhi oleh pengiriman (bukan demand lagi). */
export function fulfilledIcon() {
  return L.divIcon({
    className: "",
    html: `<div class="fb-marker" style="background:#0ca30c">✓</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  });
}

export function feedbackIcon(kind: "demand" | "supply", customColor?: string) {
  const color = customColor || (kind === "demand" ? DEMAND_COLOR : SUPPLY_COLOR);
  const letter = kind === "demand" ? "D" : "S";
  return L.divIcon({
    className: "",
    html: `<div class="fb-marker" style="background:${color}">${letter}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
  });
}
