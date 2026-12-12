// Cơ sở dữ liệu SQLite dùng module node:sqlite có sẵn (không cần cài thêm).
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { config } from './config.js';

mkdirSync(dirname(config.databasePath), { recursive: true });

export const db = new DatabaseSync(config.databasePath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  -- Khu vườn
  CREATE TABLE IF NOT EXISTS gardens (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    name         TEXT NOT NULL,
    grid_cols    INTEGER NOT NULL,
    grid_rows    INTEGER NOT NULL,
    cell_size_cm INTEGER NOT NULL,
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- Luống / khu trong vườn (hình chữ nhật trên lưới)
  CREATE TABLE IF NOT EXISTS beds (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    garden_id INTEGER NOT NULL REFERENCES gardens(id) ON DELETE CASCADE,
    name      TEXT NOT NULL,
    x INTEGER NOT NULL, y INTEGER NOT NULL,
    w INTEGER NOT NULL, h INTEGER NOT NULL,
    color     TEXT NOT NULL DEFAULT '#d9f0d3'
  );

  -- Giống hồng
  CREATE TABLE IF NOT EXISTS varieties (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL UNIQUE,
    type        TEXT,             -- bụi, leo, cổ, ngoại...
    flower_color TEXT NOT NULL DEFAULT '#e0245e',
    origin      TEXT,
    notes       TEXT
  );

  -- Từng cây hồng đặt trên sơ đồ
  CREATE TABLE IF NOT EXISTS plants (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    garden_id   INTEGER NOT NULL REFERENCES gardens(id) ON DELETE CASCADE,
    bed_id      INTEGER REFERENCES beds(id) ON DELETE SET NULL,
    variety_id  INTEGER REFERENCES varieties(id) ON DELETE SET NULL,
    code        TEXT,             -- mã cây, vd A-01
    x INTEGER NOT NULL, y INTEGER NOT NULL,
    status      TEXT NOT NULL DEFAULT 'healthy', -- healthy | sick | dormant | dead
    planted_at  TEXT,
    notes       TEXT,
    UNIQUE (garden_id, x, y)
  );

  -- Đối tượng trên sơ đồ: cổng vào, mương nước, lối đi, ghi chú
  -- points: JSON [[x,y],...] theo toạ độ ô. Cổng/ghi chú: 1 điểm; mương/lối đi: đường gấp khúc
  CREATE TABLE IF NOT EXISTS features (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    garden_id INTEGER NOT NULL REFERENCES gardens(id) ON DELETE CASCADE,
    type      TEXT NOT NULL,      -- gate | ditch | path | note
    label     TEXT,
    points    TEXT NOT NULL,
    width     REAL NOT NULL DEFAULT 1, -- bề rộng (số ô)
    notes     TEXT
  );

  -- Nhật ký chăm sóc
  CREATE TABLE IF NOT EXISTS care_logs (
    id        INTEGER PRIMARY KEY AUTOINCREMENT,
    plant_id  INTEGER NOT NULL REFERENCES plants(id) ON DELETE CASCADE,
    action    TEXT NOT NULL,      -- water | fertilize | spray | prune | other
    note      TEXT,
    done_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

/** Bảo đảm luôn có ít nhất một khu vườn, tạo từ biến môi trường. */
export function ensureDefaultGarden() {
  const row = db.prepare('SELECT id FROM gardens ORDER BY id LIMIT 1').get();
  if (row) return row.id;
  const { defaultName, gridCols, gridRows, cellSizeCm } = config.garden;
  const r = db
    .prepare('INSERT INTO gardens (name, grid_cols, grid_rows, cell_size_cm) VALUES (?, ?, ?, ?)')
    .run(defaultName, gridCols, gridRows, cellSizeCm);
  return Number(r.lastInsertRowid);
}
