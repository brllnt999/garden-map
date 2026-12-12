// Cài đặt API chạy hoàn toàn trong trình duyệt (localStorage) – dùng khi không có máy chủ, ví dụ GitHub Pages.
import type { Feature, Garden, Plant, PlantStatus } from './api';
import { sampleStore, type Store } from './sampleData';

const KEY = 'garden-map:v1';
const STATUSES: PlantStatus[] = ['healthy', 'sick', 'dormant', 'dead'];

function load(): Store {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    try { return JSON.parse(raw) as Store; } catch { /* dữ liệu hỏng → tạo lại */ }
  }
  const s = sampleStore();
  save(s);
  return s;
}
function save(s: Store) { localStorage.setItem(KEY, JSON.stringify(s)); }

/** Đọc – sửa – ghi trong một bước. */
function mutate<T>(fn: (s: Store) => T): Promise<T> {
  const s = load();
  try {
    const out = fn(s);
    save(s);
    return Promise.resolve(structuredClone(out));
  } catch (e) {
    return Promise.reject(e);
  }
}

const fail = (msg: string): never => { throw new Error(msg); };

export const localApi = {
  gardens: () => Promise.resolve(load().gardens.map(({ id, name }) => ({ id, name }))),

  garden: (id: number): Promise<Garden> => {
    const s = load();
    const g = s.gardens.find((x) => x.id === id) ?? fail('Không tìm thấy khu vườn');
    const plants: Plant[] = s.plants.filter((p) => p.garden_id === id).map((p) => {
      const v = s.varieties.find((x) => x.id === p.variety_id);
      const waters = s.care_logs.filter((c) => c.plant_id === p.id && c.action === 'water').map((c) => c.done_at).sort();
      return { ...p, variety_name: v?.name ?? null, flower_color: v?.flower_color ?? null, last_watered: waters.at(-1) ?? null };
    });
    return Promise.resolve(structuredClone({
      ...g,
      beds: s.beds.filter((b) => b.garden_id === id),
      features: s.features.filter((f) => f.garden_id === id),
      plants,
    }));
  },

  varieties: () => Promise.resolve([...load().varieties].sort((a, b) => a.name.localeCompare(b.name, 'vi'))),

  addPlant: (gardenId: number, b: Partial<Plant>) => mutate((s) => {
    if (!Number.isInteger(b.x) || !Number.isInteger(b.y)) fail('Cần x, y');
    if (s.plants.some((p) => p.garden_id === gardenId && p.x === b.x && p.y === b.y)) fail('Ô này đã có cây');
    const p = {
      id: s.nextId++, garden_id: gardenId, x: b.x!, y: b.y!, variety_id: b.variety_id ?? null, bed_id: b.bed_id ?? null,
      code: b.code ?? null, status: b.status ?? 'healthy', planted_at: b.planted_at ?? null, notes: b.notes ?? null,
    };
    s.plants.push(p);
    return p as unknown as Plant;
  }),

  updatePlant: (id: number, b: Partial<Plant>) => mutate((s) => {
    const p = s.plants.find((x) => x.id === id) ?? fail('Không tìm thấy cây');
    const { variety_name: _v, flower_color: _f, last_watered: _l, ...rest } = b;
    Object.assign(p, rest);
    if (!STATUSES.includes(p.status)) fail('status không hợp lệ');
    return p as unknown as Plant;
  }),

  deletePlant: (id: number) => mutate((s) => {
    s.plants = s.plants.filter((p) => p.id !== id);
    s.care_logs = s.care_logs.filter((c) => c.plant_id !== id);
  }),

  addFeature: (gardenId: number, b: Partial<Feature>) => mutate((s) => {
    if (!b.type || !b.points?.length) fail('Cần type và points');
    const f = { id: s.nextId++, garden_id: gardenId, type: b.type!, label: b.label ?? null, points: b.points!, width: b.width ?? 1, notes: b.notes ?? null };
    s.features.push(f);
    return f as Feature;
  }),

  updateFeature: (id: number, b: Partial<Feature>) => mutate((s) => {
    const f = s.features.find((x) => x.id === id) ?? fail('Không tìm thấy đối tượng');
    Object.assign(f, b);
    return f as Feature;
  }),

  deleteFeature: (id: number) => mutate((s) => { s.features = s.features.filter((f) => f.id !== id); }),

  logCare: (id: number, action: string, note?: string) => mutate((s) => {
    const c = { id: s.nextId++, plant_id: id, action, note: note ?? null, done_at: new Date().toISOString() };
    s.care_logs.push(c);
    return c;
  }),
};

// ----- Sao lưu / khôi phục -----

export function exportData(): string {
  return JSON.stringify(load(), null, 2);
}

export function importData(json: string) {
  const s = JSON.parse(json) as Store;
  if (s?.version !== 1 || !Array.isArray(s.gardens) || !Array.isArray(s.plants) || !Array.isArray(s.features)) {
    throw new Error('File không đúng định dạng dữ liệu vườn hồng');
  }
  save(s);
}

export function resetData() {
  save(sampleStore());
}
