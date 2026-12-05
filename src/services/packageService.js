import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';
import { randomToken } from '../lib/security.js';
import { toLocalDateTime } from '../lib/dates.js';
import { validate, required, maxLength, moneyBetween } from '../lib/validate.js';

const IMAGE_TYPES = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

export function serializePackage(row) {
  return {
    id: row.id,
    name: row.name,
    cardTitle: row.card_title,
    description: row.description,
    price: row.price_cents / 100,
    imageUrl: row.image_path,
    updatedAt: row.updated_at,
  };
}

// Recibe una imagen como data URL (data:image/png;base64,...) y la guarda en disco.
function saveImage(dataUrl) {
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!match) {
    throw badRequest('Revisa los campos marcados.', { image: 'La fotografía debe ser una imagen JPG, PNG o WEBP.' });
  }
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > config.maxUploadBytes) {
    throw badRequest('Revisa los campos marcados.', { image: 'La fotografía debe pesar menos de 3 MB.' });
  }
  fs.mkdirSync(config.uploadsDir, { recursive: true });
  const fileName = `paquete-${Date.now()}-${randomToken(4)}${IMAGE_TYPES[match[1]]}`;
  fs.writeFileSync(path.join(config.uploadsDir, fileName), buffer);
  return `/uploads/${fileName}`;
}

function removeUploadedImage(imagePath) {
  if (!imagePath?.startsWith('/uploads/')) return;
  const file = path.join(config.uploadsDir, path.basename(imagePath));
  fs.rm(file, { force: true }, () => {});
}

const packageRules = {
  name: [required('Escribe el nombre del paquete.'), maxLength(60, 'El nombre admite máximo 60 caracteres.')],
  description: [required('Describe lo que incluye el paquete.'), maxLength(200, 'La descripción admite máximo 200 caracteres.')],
  price: [required('Indica el precio del paquete.'), moneyBetween(1, 100000, 'Ingresa un precio mayor a $0 (máximo dos decimales).')],
};

export function createPackageService(db) {
  const listActive = db.prepare('SELECT * FROM packages WHERE active = 1 ORDER BY id');
  const getById = db.prepare('SELECT * FROM packages WHERE id = ?');
  const countActive = db.prepare('SELECT COUNT(*) AS n FROM packages WHERE active = 1');
  const findByName = db.prepare('SELECT id FROM packages WHERE active = 1 AND name = ? COLLATE NOCASE AND id != ?');
  const insert = db.prepare(
    `INSERT INTO packages (name, card_title, description, price_cents, image_path, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const update = db.prepare(
    'UPDATE packages SET name = ?, card_title = ?, description = ?, price_cents = ?, image_path = ?, updated_at = ? WHERE id = ?'
  );
  const deactivate = db.prepare('UPDATE packages SET active = 0, updated_at = ? WHERE id = ?');

  function requireActive(id) {
    const row = getById.get(Number(id));
    if (!row || row.active !== 1) throw notFound('El paquete no existe o fue eliminado.');
    return row;
  }

  function ensureUniqueName(name, id = 0) {
    if (findByName.get(name, id)) {
      throw conflict('Revisa los campos marcados.', { name: 'Ya existe un paquete con ese nombre.' });
    }
  }

  return {
    list() {
      return listActive.all().map(serializePackage);
    },
    get(id) {
      return serializePackage(requireActive(id));
    },
    getRaw(id) {
      return requireActive(id);
    },
    cheapest() {
      return listActive.all().sort((a, b) => a.price_cents - b.price_cents || a.id - b.id)[0] || null;
    },
    create(input) {
      const data = validate(input, {
        ...packageRules,
        image: [required('Carga una fotografía del paquete.')],
      });
      ensureUniqueName(data.name);
      const imagePath = saveImage(data.image);
      const now = toLocalDateTime();
      const result = insert.run(data.name, data.name, data.description, Math.round(Number(data.price) * 100), imagePath, now, now);
      return this.get(result.lastInsertRowid);
    },
    update(id, input) {
      const current = requireActive(id);
      const data = validate(input, packageRules);
      ensureUniqueName(data.name, current.id);
      let imagePath = current.image_path;
      if (input.image) {
        imagePath = saveImage(input.image);
      }
      // Si el nombre no cambió se conserva el título corto de la tarjeta de venta.
      const cardTitle = data.name === current.name ? current.card_title : data.name;
      update.run(data.name, cardTitle, data.description, Math.round(Number(data.price) * 100), imagePath, toLocalDateTime(), current.id);
      if (imagePath !== current.image_path) removeUploadedImage(current.image_path);
      return this.get(current.id);
    },
    remove(id) {
      const current = requireActive(id);
      if (countActive.get().n <= 1) {
        throw conflict('Debe existir al menos un paquete disponible para vender.');
      }
      // Borrado lógico: las ventas históricas siguen apuntando al paquete.
      deactivate.run(toLocalDateTime(), current.id);
      return { id: current.id };
    },
  };
}
