// Tạo file .env từ .env.example (nếu chưa có) và sinh JWT_SECRET ngẫu nhiên.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

for (const dir of ['server', 'client']) {
  const example = join(root, dir, '.env.example');
  const target = join(root, dir, '.env');
  if (existsSync(target)) {
    console.log(`• ${dir}/.env đã tồn tại, giữ nguyên`);
    continue;
  }
  let content = readFileSync(example, 'utf8');
  content = content.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${randomBytes(32).toString('hex')}`);
  writeFileSync(target, content);
  console.log(`✓ Đã tạo ${dir}/.env`);
}
