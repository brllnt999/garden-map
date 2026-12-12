import express from 'express';
import cors from 'cors';
import { mkdirSync } from 'node:fs';
import { config } from './config.js';
import { ensureDefaultGarden } from './db.js';
import { api } from './routes/api.js';

mkdirSync(config.uploadDir, { recursive: true });
ensureDefaultGarden();

const app = express();
app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: `${config.maxUploadMb}mb` }));
app.use('/uploads', express.static(config.uploadDir));
app.use('/api', api);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: config.isProd ? 'Lỗi máy chủ' : err.message });
});

app.listen(config.port, config.host, () => {
  console.log(`🌹 API vườn hồng chạy tại http://${config.host}:${config.port}/api (${config.env})`);
});
