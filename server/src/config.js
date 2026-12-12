// Đọc và kiểm tra biến môi trường tại một chỗ duy nhất.
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const str = (name, fallback) => {
  const v = process.env[name];
  if (v === undefined || v === '') {
    if (fallback === undefined) throw new Error(`Thiếu biến môi trường bắt buộc: ${name}`);
    return fallback;
  }
  return v;
};

const int = (name, fallback) => {
  const raw = str(name, String(fallback));
  const n = Number.parseInt(raw, 10);
  if (Number.isNaN(n)) throw new Error(`Biến ${name} phải là số nguyên, nhận được "${raw}"`);
  return n;
};

const num = (name, fallback) => {
  const n = Number(str(name, String(fallback)));
  if (Number.isNaN(n)) throw new Error(`Biến ${name} phải là số`);
  return n;
};

const env = str('NODE_ENV', 'development');

export const config = {
  env,
  isProd: env === 'production',
  host: str('API_HOST', '127.0.0.1'),
  port: int('API_PORT', 4000),
  corsOrigins: str('CORS_ORIGIN', 'http://localhost:5173').split(',').map((s) => s.trim()),
  logLevel: str('LOG_LEVEL', 'info'),
  timezone: str('TIMEZONE', 'Asia/Ho_Chi_Minh'),

  databasePath: resolve(serverRoot, str('DATABASE_PATH', './data/garden.db')),
  uploadDir: resolve(serverRoot, str('UPLOAD_DIR', './uploads')),
  maxUploadMb: int('MAX_UPLOAD_MB', 5),

  jwtSecret: str('JWT_SECRET', 'change-me'),
  jwtExpiresIn: str('JWT_EXPIRES_IN', '7d'),

  garden: {
    defaultName: str('GARDEN_DEFAULT_NAME', 'Vườn hồng của tôi'),
    gridCols: int('GARDEN_GRID_COLS', 20),
    gridRows: int('GARDEN_GRID_ROWS', 12),
    cellSizeCm: int('GARDEN_CELL_SIZE_CM', 50),
    lat: num('GARDEN_LAT', 21.0285),
    lon: num('GARDEN_LON', 105.8542),
  },

  care: {
    waterDays: int('CARE_WATER_INTERVAL_DAYS', 2),
    fertilizeDays: int('CARE_FERTILIZE_INTERVAL_DAYS', 14),
    sprayDays: int('CARE_SPRAY_INTERVAL_DAYS', 10),
  },

  weatherApiKey: process.env.WEATHER_API_KEY || null,
};

if (config.isProd && config.jwtSecret === 'change-me') {
  throw new Error('JWT_SECRET phải được đổi khi chạy production (chạy `npm run setup`).');
}
