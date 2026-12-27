import { transaction } from '../db/database.js';
import { badRequest, forbidden, notFound } from '../lib/errors.js';
import { toLocalDateTime } from '../lib/dates.js';
import { normalizeCardCode } from './cardService.js';

const pad4 = (n) => String(n).padStart(4, '0');

export function serializeSale(row) {
  return {
    id: row.id,
    folio: row.folio,
    createdAt: row.created_at,
    employeeId: row.user_id,
    employeeName: row.employee_name,
    packageId: row.package_id,
    packageName: row.package_name,
    listPrice: row.list_price_cents / 100,
    amount: row.amount_cents / 100,
    isFree: row.is_free === 1,
    cardCode: row.card_code || null,
    visitNumber: row.visit_number,
    visitsRequired: row.visits_required,
    status: row.pending_request ? 'pendiente' : row.status,
  };
}

const SALE_SELECT = `
  SELECT s.*, u.full_name AS employee_name, c.code AS card_code,
    EXISTS (SELECT 1 FROM cancellation_requests r WHERE r.sale_id = s.id AND r.status = 'pendiente') AS pending_request
  FROM sales s
  JOIN users u ON u.id = s.user_id
  LEFT JOIN cards c ON c.id = s.card_id`;

export function createSaleService(db, { packageService, cardService }) {
  const insertSale = db.prepare(
    `INSERT INTO sales (user_id, package_id, package_name, list_price_cents, amount_cents, card_id, visit_number, visits_required, is_free, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const setFolio = db.prepare('UPDATE sales SET folio = ? WHERE id = ?');
  const getById = db.prepare(`${SALE_SELECT} WHERE s.id = ?`);
  const recentByUser = db.prepare(`${SALE_SELECT} WHERE s.user_id = ? ORDER BY s.id DESC LIMIT ?`);
  // Busca por folio (AV-0012), por paquete (encerado) o por hora (14:3) — heurística 6.
  const searchByUser = db.prepare(
    `${SALE_SELECT} WHERE s.user_id = ?
       AND (s.folio LIKE ? OR s.package_name LIKE ? OR substr(s.created_at, 12, 5) LIKE ?)
     ORDER BY s.id DESC LIMIT ?`
  );

  return {
    create(user, input) {
      const packageId = Number(input?.packageId);
      if (!Number.isInteger(packageId) || packageId <= 0) {
        throw badRequest('Elige un paquete para continuar.', { packageId: 'Elige un paquete para continuar.' });
      }
      const hasCard = input?.hasCard === true;
      const cardCode = hasCard ? normalizeCardCode(input.cardCode) : null;

      const saleId = transaction(db, () => {
        const pkg = packageService.getRaw(packageId);
        const now = new Date();
        let visit = null;
        if (cardCode) {
          visit = cardService.registerVisit(cardCode, now);
          if (visit.isFree) {
            const cheapest = packageService.cheapest();
            if (cheapest.id !== pkg.id) {
              throw badRequest(`El lavado gratuito aplica al paquete más económico (${cheapest.name}).`);
            }
          }
        }
        const amount = visit?.isFree ? 0 : pkg.price_cents;
        const result = insertSale.run(
          user.id,
          pkg.id,
          pkg.name,
          pkg.price_cents,
          amount,
          visit?.cardId ?? null,
          visit?.visitNumber ?? null,
          visit ? visit.status.visitsRequired : null,
          visit?.isFree ? 1 : 0,
          toLocalDateTime(now)
        );
        const id = Number(result.lastInsertRowid);
        setFolio.run(`AV-${pad4(id)}`, id);
        if (visit?.isFree) cardService.completeCycle(visit.cardId);
        return id;
      });
      return serializeSale(getById.get(saleId));
    },

    get(user, id) {
      const row = getById.get(Number(id));
      if (!row) throw notFound('La venta no existe.');
      if (user.role !== 'admin' && row.user_id !== user.id) throw forbidden('Solo puedes consultar tus propias ventas.');
      return serializeSale(row);
    },

    getRaw(id) {
      return getById.get(Number(id));
    },

    recentForUser(user, search = '', limit = 30) {
      const term = String(search || '').trim().slice(0, 40).replace(/[%_]/g, '');
      const like = `%${term}%`;
      const rows = term ? searchByUser.all(user.id, like, like, like, limit) : recentByUser.all(user.id, limit);
      return rows.map(serializeSale);
    },
  };
}
