import { badRequest } from '../lib/errors.js';
import { eachDay, isValidDateKey, toLocalDate } from '../lib/dates.js';
import { serializeSale } from './saleService.js';

const MAX_RANGE_DAYS = 366;

function requireDate(value, field, label) {
  if (!isValidDateKey(value)) {
    throw badRequest('Revisa los campos marcados.', { [field]: `Ingresa una ${label} válida.` });
  }
  return value;
}

export function createReportService(db) {
  const dayTotals = db.prepare(
    `SELECT COUNT(*) AS packages, COALESCE(SUM(amount_cents), 0) AS income, COALESCE(SUM(is_free), 0) AS free
     FROM sales WHERE status = 'vigente' AND substr(created_at, 1, 10) = ?`
  );
  const dayByEmployee = db.prepare(
    `SELECT u.id, u.full_name, COUNT(*) AS packages, COALESCE(SUM(s.amount_cents), 0) AS income
     FROM sales s JOIN users u ON u.id = s.user_id
     WHERE s.status = 'vigente' AND substr(s.created_at, 1, 10) = ?
     GROUP BY u.id ORDER BY income DESC, u.full_name`
  );
  const dayCancellations = db.prepare(
    `SELECT s.folio, s.amount_cents, s.package_name, s.is_free, u.full_name AS employee_name,
       r.reason, r.resolved_at, a.full_name AS approver_name
     FROM sales s
     JOIN users u ON u.id = s.user_id
     LEFT JOIN cancellation_requests r ON r.sale_id = s.id AND r.status = 'aprobada'
     LEFT JOIN users a ON a.id = r.resolved_by
     WHERE s.status = 'cancelada' AND substr(s.created_at, 1, 10) = ?
     ORDER BY s.id`
  );
  const rangeByDay = db.prepare(
    `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS packages, COALESCE(SUM(amount_cents), 0) AS income
     FROM sales WHERE status = 'vigente' AND substr(created_at, 1, 10) BETWEEN ? AND ?
     GROUP BY day`
  );
  const salesOfDay = db.prepare(
    `SELECT s.*, u.full_name AS employee_name, c.code AS card_code,
       EXISTS (SELECT 1 FROM cancellation_requests r WHERE r.sale_id = s.id AND r.status = 'pendiente') AS pending_request
     FROM sales s JOIN users u ON u.id = s.user_id LEFT JOIN cards c ON c.id = s.card_id
     WHERE substr(s.created_at, 1, 10) = ?
     ORDER BY u.full_name, s.id DESC`
  );

  return {
    daySummary(date = toLocalDate()) {
      requireDate(date, 'date', 'fecha');
      const totals = dayTotals.get(date);
      const employees = dayByEmployee.all(date).map((r) => ({
        id: r.id,
        name: r.full_name,
        packages: r.packages,
        income: r.income / 100,
      }));
      const cancellations = dayCancellations.all(date).map((r) => ({
        folio: r.folio,
        amount: r.amount_cents / 100,
        packageName: r.package_name,
        isFree: r.is_free === 1,
        employeeName: r.employee_name,
        approverName: r.approver_name,
        reason: r.reason,
        resolvedAt: r.resolved_at,
      }));
      return {
        date,
        income: totals.income / 100,
        packages: totals.packages,
        freeWashes: totals.free,
        employees,
        cancellations,
        cancelledAmount: cancellations.reduce((a, c) => a + c.amount, 0),
      };
    },

    range(from, to) {
      requireDate(from, 'from', 'fecha inicial');
      requireDate(to, 'to', 'fecha final');
      if (from > to) {
        throw badRequest('Revisa los campos marcados.', { to: 'La fecha final debe ser igual o posterior a la inicial.' });
      }
      const days = eachDay(from, to);
      if (days.length > MAX_RANGE_DAYS) {
        throw badRequest('Revisa los campos marcados.', { to: 'El periodo no puede ser mayor a un año.' });
      }
      const byDay = new Map(rangeByDay.all(from, to).map((r) => [r.day, r]));
      const rows = days.map((day) => {
        const r = byDay.get(day);
        return { date: day, packages: r?.packages ?? 0, income: (r?.income ?? 0) / 100 };
      });
      return {
        from,
        to,
        days: rows,
        totalPackages: rows.reduce((a, r) => a + r.packages, 0),
        totalIncome: rows.reduce((a, r) => a + r.income, 0),
      };
    },

    salesByEmployee(date = toLocalDate()) {
      requireDate(date, 'date', 'fecha');
      const groups = new Map();
      for (const row of salesOfDay.all(date)) {
        const sale = serializeSale(row);
        if (!groups.has(row.user_id)) {
          groups.set(row.user_id, { id: row.user_id, name: row.employee_name, packages: 0, income: 0, sales: [] });
        }
        const group = groups.get(row.user_id);
        group.sales.push(sale);
        if (row.status === 'vigente') {
          group.packages += 1;
          group.income += sale.amount;
        }
      }
      const employees = [...groups.values()].sort((a, b) => b.income - a.income || a.name.localeCompare(b.name));
      return {
        date,
        employees,
        totalPackages: employees.reduce((a, e) => a + e.packages, 0),
        totalIncome: employees.reduce((a, e) => a + e.income, 0),
      };
    },
  };
}
