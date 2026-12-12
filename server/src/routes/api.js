import { Router } from 'express';
import { db } from '../db.js';
import { config } from '../config.js';

export const api = Router();

const STATUSES = ['healthy', 'sick', 'dormant', 'dead'];
const ACTIONS = ['water', 'fertilize', 'spray', 'prune', 'other'];

const notFound = (res, what) => res.status(404).json({ error: `Không tìm thấy ${what}` });

api.get('/health', (_req, res) => res.json({ ok: true, env: config.env }));

api.get('/config', (_req, res) => res.json({ garden: config.garden, care: config.care }));

// ----- Khu vườn -----
api.get('/gardens', (_req, res) => res.json(db.prepare('SELECT * FROM gardens').all()));

api.get('/gardens/:id', (req, res) => {
  const garden = db.prepare('SELECT * FROM gardens WHERE id = ?').get(req.params.id);
  if (!garden) return notFound(res, 'khu vườn');
  const beds = db.prepare('SELECT * FROM beds WHERE garden_id = ?').all(garden.id);
  const plants = db
    .prepare(
      `SELECT p.*, v.name AS variety_name, v.flower_color,
              (SELECT MAX(done_at) FROM care_logs c WHERE c.plant_id = p.id AND c.action = 'water') AS last_watered
         FROM plants p LEFT JOIN varieties v ON v.id = p.variety_id
        WHERE p.garden_id = ?`,
    )
    .all(garden.id);
  const features = db
    .prepare('SELECT * FROM features WHERE garden_id = ?')
    .all(garden.id)
    .map((f) => ({ ...f, points: JSON.parse(f.points) }));
  res.json({ ...garden, beds, plants, features });
});

// ----- Đối tượng: cổng, mương, lối đi, ghi chú -----
const FEATURE_TYPES = ['gate', 'ditch', 'path', 'note'];
const validPoints = (p) =>
  Array.isArray(p) && p.length > 0 && p.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite));

const readFeature = (id) => {
  const f = db.prepare('SELECT * FROM features WHERE id = ?').get(id);
  return f && { ...f, points: JSON.parse(f.points) };
};

api.post('/gardens/:id/features', (req, res) => {
  const { type, label, points, width = 1, notes } = req.body ?? {};
  if (!FEATURE_TYPES.includes(type)) return res.status(400).json({ error: `type phải là ${FEATURE_TYPES.join('|')}` });
  if (!validPoints(points)) return res.status(400).json({ error: 'points phải là [[x,y],...]' });
  const r = db
    .prepare('INSERT INTO features (garden_id, type, label, points, width, notes) VALUES (?, ?, ?, ?, ?, ?)')
    .run(req.params.id, type, label ?? null, JSON.stringify(points), width, notes ?? null);
  res.status(201).json(readFeature(r.lastInsertRowid));
});

api.patch('/features/:id', (req, res) => {
  const f = readFeature(req.params.id);
  if (!f) return notFound(res, 'đối tượng');
  const next = { ...f, ...req.body };
  if (!FEATURE_TYPES.includes(next.type) || !validPoints(next.points)) {
    return res.status(400).json({ error: 'type hoặc points không hợp lệ' });
  }
  db.prepare('UPDATE features SET type=?, label=?, points=?, width=?, notes=? WHERE id=?').run(
    next.type, next.label, JSON.stringify(next.points), next.width, next.notes, f.id,
  );
  res.json(readFeature(f.id));
});

api.delete('/features/:id', (req, res) => {
  const r = db.prepare('DELETE FROM features WHERE id = ?').run(req.params.id);
  return r.changes ? res.status(204).end() : notFound(res, 'đối tượng');
});

// ----- Luống -----
api.post('/gardens/:id/beds', (req, res) => {
  const { name, x, y, w, h, color } = req.body ?? {};
  if (!name || [x, y, w, h].some((n) => !Number.isInteger(n))) {
    return res.status(400).json({ error: 'Cần name, x, y, w, h (số nguyên)' });
  }
  const r = db
    .prepare('INSERT INTO beds (garden_id, name, x, y, w, h, color) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(req.params.id, name, x, y, w, h, color ?? '#d9f0d3');
  res.status(201).json(db.prepare('SELECT * FROM beds WHERE id = ?').get(r.lastInsertRowid));
});

api.delete('/beds/:id', (req, res) => {
  const r = db.prepare('DELETE FROM beds WHERE id = ?').run(req.params.id);
  return r.changes ? res.status(204).end() : notFound(res, 'luống');
});

// ----- Giống hồng -----
api.get('/varieties', (_req, res) => res.json(db.prepare('SELECT * FROM varieties ORDER BY name').all()));

api.post('/varieties', (req, res) => {
  const { name, type, flower_color, origin, notes } = req.body ?? {};
  if (!name) return res.status(400).json({ error: 'Cần name' });
  try {
    const r = db
      .prepare('INSERT INTO varieties (name, type, flower_color, origin, notes) VALUES (?, ?, ?, ?, ?)')
      .run(name, type ?? null, flower_color ?? '#e0245e', origin ?? null, notes ?? null);
    res.status(201).json(db.prepare('SELECT * FROM varieties WHERE id = ?').get(r.lastInsertRowid));
  } catch (e) {
    res.status(409).json({ error: 'Giống hồng đã tồn tại' });
  }
});

// ----- Cây hồng -----
api.post('/gardens/:id/plants', (req, res) => {
  const { x, y, variety_id, bed_id, code, status = 'healthy', planted_at, notes } = req.body ?? {};
  if (!Number.isInteger(x) || !Number.isInteger(y)) return res.status(400).json({ error: 'Cần x, y' });
  if (!STATUSES.includes(status)) return res.status(400).json({ error: `status phải là ${STATUSES.join('|')}` });
  try {
    const r = db
      .prepare(
        `INSERT INTO plants (garden_id, x, y, variety_id, bed_id, code, status, planted_at, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(req.params.id, x, y, variety_id ?? null, bed_id ?? null, code ?? null, status, planted_at ?? null, notes ?? null);
    res.status(201).json(db.prepare('SELECT * FROM plants WHERE id = ?').get(r.lastInsertRowid));
  } catch {
    res.status(409).json({ error: 'Ô này đã có cây' });
  }
});

api.patch('/plants/:id', (req, res) => {
  const plant = db.prepare('SELECT * FROM plants WHERE id = ?').get(req.params.id);
  if (!plant) return notFound(res, 'cây');
  const next = { ...plant, ...req.body };
  if (!STATUSES.includes(next.status)) return res.status(400).json({ error: 'status không hợp lệ' });
  db.prepare(
    `UPDATE plants SET x=?, y=?, variety_id=?, bed_id=?, code=?, status=?, planted_at=?, notes=? WHERE id=?`,
  ).run(next.x, next.y, next.variety_id, next.bed_id, next.code, next.status, next.planted_at, next.notes, plant.id);
  res.json(db.prepare('SELECT * FROM plants WHERE id = ?').get(plant.id));
});

api.delete('/plants/:id', (req, res) => {
  const r = db.prepare('DELETE FROM plants WHERE id = ?').run(req.params.id);
  return r.changes ? res.status(204).end() : notFound(res, 'cây');
});

// ----- Nhật ký chăm sóc -----
api.get('/plants/:id/care', (req, res) =>
  res.json(db.prepare('SELECT * FROM care_logs WHERE plant_id = ? ORDER BY done_at DESC').all(req.params.id)),
);

api.post('/plants/:id/care', (req, res) => {
  const { action, note } = req.body ?? {};
  if (!ACTIONS.includes(action)) return res.status(400).json({ error: `action phải là ${ACTIONS.join('|')}` });
  const r = db.prepare('INSERT INTO care_logs (plant_id, action, note) VALUES (?, ?, ?)').run(req.params.id, action, note ?? null);
  res.status(201).json(db.prepare('SELECT * FROM care_logs WHERE id = ?').get(r.lastInsertRowid));
});
