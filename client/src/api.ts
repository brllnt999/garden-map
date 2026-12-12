import { env } from './env';
import { localApi } from './localApi';

export type PlantStatus = 'healthy' | 'sick' | 'dormant' | 'dead';

export interface Bed { id: number; name: string; x: number; y: number; w: number; h: number; color: string }
export interface Plant {
  id: number; x: number; y: number; code: string | null; status: PlantStatus;
  variety_id: number | null; variety_name: string | null; flower_color: string | null;
  bed_id: number | null; planted_at: string | null; notes: string | null; last_watered: string | null;
}
export interface Variety { id: number; name: string; type: string | null; flower_color: string; origin: string | null }
export type FeatureType = 'gate' | 'ditch' | 'path' | 'note';
export interface Feature {
  id: number; type: FeatureType; label: string | null;
  /** Toạ độ theo ô (có thể lẻ). Cổng/ghi chú: 1 điểm; mương/lối đi: đường gấp khúc. */
  points: [number, number][]; width: number; notes: string | null;
}
export interface Garden {
  id: number; name: string; grid_cols: number; grid_rows: number; cell_size_cm: number;
  beds: Bed[]; plants: Plant[]; features: Feature[];
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${env.apiUrl}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? res.statusText);
  return res.status === 204 ? (undefined as T) : res.json();
}

const httpApi = {
  gardens: () => req<{ id: number; name: string }[]>('/gardens'),
  garden: (id: number) => req<Garden>(`/gardens/${id}`),
  varieties: () => req<Variety[]>('/varieties'),
  addPlant: (gardenId: number, body: Partial<Plant>) =>
    req<Plant>(`/gardens/${gardenId}/plants`, { method: 'POST', body: JSON.stringify(body) }),
  updatePlant: (id: number, body: Partial<Plant>) =>
    req<Plant>(`/plants/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deletePlant: (id: number) => req<void>(`/plants/${id}`, { method: 'DELETE' }),
  addFeature: (gardenId: number, body: Partial<Feature>) =>
    req<Feature>(`/gardens/${gardenId}/features`, { method: 'POST', body: JSON.stringify(body) }),
  updateFeature: (id: number, body: Partial<Feature>) =>
    req<Feature>(`/features/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteFeature: (id: number) => req<void>(`/features/${id}`, { method: 'DELETE' }),
  logCare:(id: number, action: string, note?: string) =>
    req(`/plants/${id}/care`, { method: 'POST', body: JSON.stringify({ action, note }) }),
};

/** Nguồn dữ liệu đang dùng, chọn theo VITE_DATA_MODE. */
export const api: typeof httpApi = env.dataMode === 'local' ? localApi : httpApi;
