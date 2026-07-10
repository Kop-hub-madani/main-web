import type { AppData } from "./types";

const STORAGE_KEY = "koperasi-map-data-v2";

// Pusat peta default: Indonesia (sebelum di-fit ke sebaran koperasi asli).
export const MAP_CENTER: [number, number] = [-2.5, 118];
export const MAP_ZOOM = 5;

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function freshData(): AppData {
  return { koperasi: [], feedback: [], shipments: [] };
}

export function loadData(): AppData {
  if (typeof window === "undefined") return freshData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      if (Array.isArray(parsed.koperasi) && Array.isArray(parsed.feedback)) {
        // migrasi data lama: belum ada `shipments` / `status` laporan
        return {
          ...parsed,
          shipments: parsed.shipments ?? [],
          feedback: parsed.feedback.map((f) => ({
            ...f,
            status: f.status ?? "approved",
          })),
        };
      }
    }
  } catch {
    // data korup → mulai ulang dari kosong
  }
  const initial = freshData();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
  return initial;
}

export function saveData(data: AppData): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function resetData(): AppData {
  const initial = freshData();
  saveData(initial);
  return initial;
}
