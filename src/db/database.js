import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { config } from '../config.js';
import { hashPassword } from '../lib/security.js';
import { toLocalDateTime } from '../lib/dates.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'employee')),
  phone TEXT,
  hire_date TEXT,
  shift TEXT CHECK (shift IN ('Matutino', 'Vespertino') OR shift IS NULL),
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  device_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sessions_device ON sessions(device_id, revoked);

CREATE TABLE IF NOT EXISTS packages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  card_title TEXT NOT NULL,
  description TEXT NOT NULL,
  price_cents INTEGER NOT NULL CHECK (price_cents >= 0),
  image_path TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS promotion (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  visits_required INTEGER NOT NULL,
  period_days INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS cards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE COLLATE NOCASE,
  period_start TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sales (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  folio TEXT UNIQUE,
  user_id INTEGER NOT NULL REFERENCES users(id),
  package_id INTEGER NOT NULL REFERENCES packages(id),
  package_name TEXT NOT NULL,
  list_price_cents INTEGER NOT NULL,
  amount_cents INTEGER NOT NULL,
  card_id INTEGER REFERENCES cards(id),
  visit_number INTEGER,
  visits_required INTEGER,
  is_free INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'vigente' CHECK (status IN ('vigente', 'cancelada')),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sales_created ON sales(created_at);
CREATE INDEX IF NOT EXISTS idx_sales_card ON sales(card_id, created_at);

CREATE TABLE IF NOT EXISTS cancellation_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sale_id INTEGER NOT NULL REFERENCES sales(id),
  requested_by INTEGER NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pendiente' CHECK (status IN ('pendiente', 'aprobada', 'rechazada')),
  created_at TEXT NOT NULL,
  resolved_at TEXT,
  resolved_by INTEGER REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_cancel_status ON cancellation_requests(status);
`;

const BASE_PACKAGES = [
  ['Paquete 1 · Lavado express', 'Paquete 1 · Express', 'Lavado exterior, enjuague y secado a mano.', 8000, '/assets/img/paquete-1.jpg'],
  ['Paquete 2 · Lavado y aspirado', 'Paquete 2 · Aspirado', 'Lavado exterior y aspirado de asientos y alfombras.', 10000, '/assets/img/paquete-2.jpg'],
  ['Paquete 3 · Encerado', 'Paquete 3 · Encerado', 'Lavado exterior y aplicación de cera protectora.', 14000, '/assets/img/paquete-3.jpg'],
  ['Paquete 4 · Llantas', 'Paquete 4 · Llantas', 'Lavado, aspirado y limpieza profunda de llantas.', 16000, '/assets/img/paquete-4.jpg'],
  ['Paquete 5 · Interior', 'Paquete 5 · Interior', 'Lavado y limpieza detallada de interiores.', 20000, '/assets/img/paquete-5.jpg'],
  ['Paquete 6 · Completo', 'Paquete 6 · Completo', 'Lavado, aspirado, encerado y detalle de llantas.', 25000, '/assets/img/paquete-6.jpg'],
];

const BASE_USERS = [
  { username: 'admin', password: 'admin123', full_name: 'María López', role: 'admin' },
  { username: 'ana.garcia', password: 'empleado123', full_name: 'Ana García', role: 'employee', phone: '5523456781', hire_date: '2026-01-12', shift: 'Matutino' },
  { username: 'luis.mendoza', password: 'empleado123', full_name: 'Luis Mendoza', role: 'employee', phone: '5534567892', hire_date: '2026-03-03', shift: 'Matutino' },
  { username: 'carlos.ruiz', password: 'empleado123', full_name: 'Carlos Ruiz', role: 'employee', phone: '5545678903', hire_date: '2026-04-15', shift: 'Vespertino' },
];

export function openDatabase(file = config.dbFile) {
  if (file !== ':memory:') {
    fs.mkdirSync(config.dataDir, { recursive: true });
    fs.mkdirSync(config.uploadsDir, { recursive: true });
  }
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec(SCHEMA);
  seedBase(db);
  return db;
}

function seedBase(db) {
  const now = toLocalDateTime();
  const userCount = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (userCount === 0) {
    const insert = db.prepare(
      `INSERT INTO users (username, password_hash, full_name, role, phone, hire_date, shift, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const u of BASE_USERS) {
      insert.run(u.username, hashPassword(u.password), u.full_name, u.role, u.phone ?? null, u.hire_date ?? null, u.shift ?? null, now);
    }
  }
  const packageCount = db.prepare('SELECT COUNT(*) AS n FROM packages').get().n;
  if (packageCount === 0) {
    const insert = db.prepare(
      `INSERT INTO packages (name, card_title, description, price_cents, image_path, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of BASE_PACKAGES) insert.run(...p, now, now);
  }
  db.prepare(
    `INSERT OR IGNORE INTO promotion (id, visits_required, period_days, active, updated_at) VALUES (1, 5, 30, 1, ?)`
  ).run(now);
}

// Ejecuta una función dentro de una transacción.
export function transaction(db, fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}
