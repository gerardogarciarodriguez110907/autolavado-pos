import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function readInt(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const dataDir = process.env.AUTOLAVADO_DATA_DIR
  ? path.resolve(process.env.AUTOLAVADO_DATA_DIR)
  : path.join(rootDir, 'data');

export const config = {
  rootDir,
  publicDir: path.join(rootDir, 'public'),
  dataDir,
  uploadsDir: path.join(dataDir, 'uploads'),
  dbFile: path.join(dataDir, 'autolavado.db'),
  host: process.env.HOST || '127.0.0.1',
  port: readInt(process.env.PORT, 3000),
  sessionHours: readInt(process.env.SESSION_HOURS, 12),
  maxUploadBytes: 3 * 1024 * 1024,
  maxJsonBytes: 6 * 1024 * 1024,
  businessName: 'Autolavado',
};
