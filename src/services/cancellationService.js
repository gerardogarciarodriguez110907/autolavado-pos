import { transaction } from '../db/database.js';
import { badRequest, conflict, forbidden, notFound } from '../lib/errors.js';
import { toLocalDateTime } from '../lib/dates.js';
import { validate, required, minLength, maxLength, oneOf } from '../lib/validate.js';

function serializeRequest(row) {
  return {
    id: row.id,
    status: row.status,
    reason: row.reason,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at,
    sale: {
      id: row.sale_id,
      folio: row.folio,
      amount: row.amount_cents / 100,
      packageName: row.package_name,
      status: row.sale_status,
      isFree: row.is_free === 1,
      cardCode: row.card_code || null,
      visitNumber: row.visit_number,
      createdAt: row.sale_created_at,
    },
    employeeName: row.employee_name,
  };
}

export function createCancellationService(db, { saleService }) {
  const pendingForSale = db.prepare(`SELECT id FROM cancellation_requests WHERE sale_id = ? AND status = 'pendiente'`);
  const insert = db.prepare(
    'INSERT INTO cancellation_requests (sale_id, requested_by, reason, created_at) VALUES (?, ?, ?, ?)'
  );
  const baseSelect = `
    SELECT r.*, s.folio, s.amount_cents, s.package_name, s.status AS sale_status, s.is_free, s.visit_number,
      s.created_at AS sale_created_at, c.code AS card_code, u.full_name AS employee_name
    FROM cancellation_requests r
    JOIN sales s ON s.id = r.sale_id
    LEFT JOIN cards c ON c.id = s.card_id
    JOIN users u ON u.id = r.requested_by`;
  const getById = db.prepare(`${baseSelect} WHERE r.id = ?`);
  const listAll = db.prepare(`${baseSelect} ORDER BY CASE r.status WHEN 'pendiente' THEN 0 ELSE 1 END, r.id DESC LIMIT 200`);
  const listByStatus = db.prepare(`${baseSelect} WHERE r.status = ? ORDER BY r.id DESC LIMIT 200`);
  const resolve = db.prepare('UPDATE cancellation_requests SET status = ?, resolved_at = ?, resolved_by = ? WHERE id = ?');
  const cancelSale = db.prepare(`UPDATE sales SET status = 'cancelada' WHERE id = ?`);
  const countPending = db.prepare(`SELECT COUNT(*) AS n FROM cancellation_requests WHERE status = 'pendiente'`);
  const saleRow = db.prepare('SELECT * FROM sales WHERE id = ?');
  const cardRow = db.prepare('SELECT * FROM cards WHERE id = ?');
  const previousCycleVisits = db.prepare(
    `SELECT created_at FROM sales
     WHERE card_id = ? AND status = 'vigente' AND id < ? AND is_free = 0
     ORDER BY id DESC LIMIT ?`
  );
  const setCardPeriod = db.prepare('UPDATE cards SET period_start = ? WHERE id = ?');

  // Si se cancela el lavado gratuito, el cliente conserva su beneficio:
  // la tarjeta regresa al ciclo anterior con las visitas ya acumuladas (heurística 3).
  function restoreFreeWash(saleId) {
    const sale = saleRow.get(saleId);
    if (!sale || sale.is_free !== 1 || !sale.card_id) return false;
    const card = cardRow.get(sale.card_id);
    if (!card || card.period_start) return false; // ya inició un ciclo nuevo: no se modifica
    const needed = Math.max((sale.visits_required || 1) - 1, 1);
    const visits = previousCycleVisits.all(sale.card_id, sale.id, needed);
    if (!visits.length) return false;
    const start = visits[visits.length - 1].created_at;
    setCardPeriod.run(start, sale.card_id);
    return true;
  }

  function requirePending(id) {
    const row = getById.get(Number(id));
    if (!row) throw notFound('La solicitud no existe.');
    if (row.status !== 'pendiente') throw conflict('Esta solicitud ya fue resuelta.');
    return row;
  }

  return {
    create(user, input) {
      const data = validate(input, {
        saleId: [required('Selecciona una venta de la lista.')],
        reason: [
          required('El motivo de la cancelación es obligatorio.'),
          minLength(10, 'Explica el motivo con al menos 10 caracteres.'),
          maxLength(300, 'El motivo admite máximo 300 caracteres.'),
        ],
      });
      const sale = saleService.getRaw(data.saleId);
      if (!sale) throw notFound('La venta no existe.');
      if (sale.user_id !== user.id) throw forbidden('Solo puedes solicitar la cancelación de tus propias ventas.');
      if (sale.status === 'cancelada') throw conflict('Esta venta ya está cancelada.');
      if (pendingForSale.get(sale.id)) throw conflict('Esta venta ya tiene una solicitud pendiente de aprobación.');
      const result = insert.run(sale.id, user.id, data.reason, toLocalDateTime());
      return serializeRequest(getById.get(result.lastInsertRowid));
    },

    list(status) {
      if (status && status !== 'todas') {
        const valid = oneOf(['pendiente', 'aprobada', 'rechazada'], 'x')(status);
        if (valid) throw badRequest('Filtro de estado no válido.');
        return listByStatus.all(status).map(serializeRequest);
      }
      return listAll.all().map(serializeRequest);
    },

    pendingCount() {
      return countPending.get().n;
    },

    approve(admin, id) {
      return transaction(db, () => {
        const row = requirePending(id);
        resolve.run('aprobada', toLocalDateTime(), admin.id, row.id);
        cancelSale.run(row.sale_id);
        const benefitRestored = restoreFreeWash(row.sale_id);
        return { ...serializeRequest(getById.get(row.id)), benefitRestored };
      });
    },

    reject(admin, id) {
      const row = requirePending(id);
      resolve.run('rechazada', toLocalDateTime(), admin.id, row.id);
      return serializeRequest(getById.get(row.id));
    },
  };
}
