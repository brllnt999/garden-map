// Tạo dữ liệu mẫu: vài giống hồng, 2 luống và một số cây.
import { db, ensureDefaultGarden } from './db.js';

const gardenId = ensureDefaultGarden();

const varieties = [
  ['Hồng cổ Sa Pa', 'cổ', '#e75480', 'Việt Nam'],
  ['Juliet', 'bụi', '#f4a582', 'Anh (David Austin)'],
  ['Pierre de Ronsard', 'leo', '#f7c6d0', 'Pháp'],
  ['Black Baccara', 'bụi', '#6b0f1a', 'Pháp'],
  ['Hồng bạch', 'cổ', '#fdfdfd', 'Việt Nam'],
];
const insV = db.prepare('INSERT OR IGNORE INTO varieties (name, type, flower_color, origin) VALUES (?, ?, ?, ?)');
for (const v of varieties) insV.run(...v);
const vIds = db.prepare('SELECT id FROM varieties ORDER BY id').all().map((r) => r.id);

if (!db.prepare('SELECT 1 FROM beds WHERE garden_id = ?').get(gardenId)) {
  const insB = db.prepare('INSERT INTO beds (garden_id, name, x, y, w, h, color) VALUES (?, ?, ?, ?, ?, ?, ?)');
  const bedA = Number(insB.run(gardenId, 'Luống A', 1, 1, 8, 4, '#d9f0d3').lastInsertRowid);
  const bedB = Number(insB.run(gardenId, 'Luống B', 11, 1, 8, 4, '#e8f3d6').lastInsertRowid);

  const insP = db.prepare(
    'INSERT INTO plants (garden_id, bed_id, variety_id, code, x, y, status, planted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  );
  let i = 0;
  for (const [bed, prefix, x0] of [[bedA, 'A', 1], [bedB, 'B', 11]]) {
    for (let y = 1; y <= 4; y += 2) {
      for (let x = x0; x < x0 + 8; x += 2) {
        i++;
        const status = i % 7 === 0 ? 'sick' : 'healthy';
        insP.run(gardenId, bed, vIds[i % vIds.length], `${prefix}-${String(i).padStart(2, '0')}`, x, y, status, '2026-03-01');
      }
    }
  }
}

if (!db.prepare('SELECT 1 FROM features WHERE garden_id = ?').get(gardenId)) {
  const insF = db.prepare('INSERT INTO features (garden_id, type, label, points, width, notes) VALUES (?, ?, ?, ?, ?, ?)');
  // Cổng ở giữa cạnh dưới
  insF.run(gardenId, 'gate', 'Cổng chính', JSON.stringify([[10, 11.6]]), 2, 'Cổng sắt, mở vào trong');
  // Mương chạy dọc cạnh phải rồi rẽ dọc cạnh dưới
  insF.run(gardenId, 'ditch', 'Mương tưới', JSON.stringify([[19.5, 0], [19.5, 10.5], [12, 10.5]]), 0.8, 'Lấy nước từ giếng phía đông');
  // Lối đi từ cổng lên giữa hai luống
  insF.run(gardenId, 'path', 'Lối đi chính', JSON.stringify([[10, 12], [10, 0.5]]), 1.5, null);
  insF.run(gardenId, 'note', 'Khu ươm cây con (dự kiến)', JSON.stringify([[4, 8]]), 1, null);
}

console.log('✓ Đã tạo dữ liệu mẫu cho vườn', gardenId);
