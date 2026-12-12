// Dữ liệu mẫu cho chế độ lưu trong trình duyệt (giống server/src/seed.js).
import type { Bed, Feature, PlantStatus, Variety } from './api';

export interface StoredPlant {
  id: number; garden_id: number; bed_id: number | null; variety_id: number | null;
  code: string | null; x: number; y: number; status: PlantStatus; planted_at: string | null; notes: string | null;
}
export interface StoredCare { id: number; plant_id: number; action: string; note: string | null; done_at: string }
export interface StoredGarden { id: number; name: string; grid_cols: number; grid_rows: number; cell_size_cm: number; created_at: string }

export interface Store {
  version: 1;
  nextId: number;
  gardens: StoredGarden[];
  beds: (Bed & { garden_id: number })[];
  varieties: Variety[];
  plants: StoredPlant[];
  features: (Feature & { garden_id: number })[];
  care_logs: StoredCare[];
}

export function sampleStore(): Store {
  let id = 1;
  const next = () => id++;
  const garden: StoredGarden = {
    id: next(), name: 'Vườn hồng của tôi', grid_cols: 20, grid_rows: 12, cell_size_cm: 50,
    created_at: new Date().toISOString(),
  };
  const varieties: Variety[] = [
    ['Hồng cổ Sa Pa', 'cổ', '#e75480', 'Việt Nam'],
    ['Juliet', 'bụi', '#f4a582', 'Anh (David Austin)'],
    ['Pierre de Ronsard', 'leo', '#f7c6d0', 'Pháp'],
    ['Black Baccara', 'bụi', '#6b0f1a', 'Pháp'],
    ['Hồng bạch', 'cổ', '#fdfdfd', 'Việt Nam'],
  ].map(([name, type, flower_color, origin]) => ({ id: next(), name, type, flower_color, origin }));

  const bedA = { id: next(), garden_id: garden.id, name: 'Luống A', x: 1, y: 1, w: 8, h: 4, color: '#d9f0d3' };
  const bedB = { id: next(), garden_id: garden.id, name: 'Luống B', x: 11, y: 1, w: 8, h: 4, color: '#e8f3d6' };

  const plants: StoredPlant[] = [];
  let i = 0;
  for (const [bed, prefix, x0] of [[bedA, 'A', 1], [bedB, 'B', 11]] as const) {
    for (let y = 1; y <= 4; y += 2) {
      for (let x = x0; x < x0 + 8; x += 2) {
        i++;
        plants.push({
          id: next(), garden_id: garden.id, bed_id: bed.id, variety_id: varieties[i % varieties.length].id,
          code: `${prefix}-${String(i).padStart(2, '0')}`, x, y,
          status: i % 7 === 0 ? 'sick' : 'healthy', planted_at: '2026-03-01', notes: null,
        });
      }
    }
  }

  const f = (type: Feature['type'], label: string, points: [number, number][], width: number, notes: string | null) =>
    ({ id: next(), garden_id: garden.id, type, label, points, width, notes });
  const features = [
    f('gate', 'Cổng chính', [[10, 11.6]], 2, 'Cổng sắt, mở vào trong'),
    f('ditch', 'Mương tưới', [[19.5, 0], [19.5, 10.5], [12, 10.5]], 0.8, 'Lấy nước từ giếng phía đông'),
    f('path', 'Lối đi chính', [[10, 12], [10, 0.5]], 1.5, null),
    f('note', 'Khu ươm cây con (dự kiến)', [[4, 8]], 1, null),
  ];

  return { version: 1, nextId: id, gardens: [garden], beds: [bedA, bedB], varieties, plants, features, care_logs: [] };
}
