import { Router } from '../lib/http.js';
import { forbidden } from '../lib/errors.js';
import { publicUser } from '../services/authService.js';
import { buildTicketPdf } from '../lib/pdf.js';

const requireRole = (role) => (ctx) => {
  if (ctx.user.role !== role) throw forbidden();
};

// Define todas las rutas de la API. Cada handler recibe ctx = { req, res, params, query, body, user, services }.
export function createApiRouter(services) {
  const r = new Router();
  const { auth, packages, promotion, cards, sales, cancellations, reports, employees } = services;
  const admin = requireRole('admin');
  const employee = requireRole('employee');

  // --- Sesión ---
  r.post('/api/auth/login', { public: true }, (ctx) => {
    const result = auth.login(ctx.body, ctx.deviceId);
    ctx.setCookie('al_session', result.token, { maxAge: result.maxAge });
    return { user: result.user };
  });
  r.post('/api/auth/logout', { public: true }, (ctx) => {
    auth.logout(ctx.cookies.al_session);
    ctx.setCookie('al_session', '', { maxAge: 0 });
    return { ok: true };
  });
  r.get('/api/auth/me', (ctx) => ({ user: publicUser(ctx.user) }));

  // --- Paquetes ---
  r.get('/api/packages', () => ({ packages: packages.list() }));
  r.get('/api/packages/:id', (ctx) => ({ package: packages.get(ctx.params.id) }));
  r.post('/api/packages', admin, (ctx) => ({ package: packages.create(ctx.body) }));
  r.put('/api/packages/:id', admin, (ctx) => ({ package: packages.update(ctx.params.id, ctx.body) }));
  r.delete('/api/packages/:id', admin, (ctx) => packages.remove(ctx.params.id));

  // --- Promoción y tarjetas ---
  r.get('/api/promotion', () => ({ promotion: promotion.get() }));
  r.put('/api/promotion', admin, (ctx) => ({ promotion: promotion.update(ctx.body) }));
  // Entrega una tarjeta física nueva con el siguiente número libre.
  r.post('/api/cards', employee, () => ({ card: cards.issue() }));
  r.get('/api/cards/:code', employee, (ctx) => {
    const { normalizeCardCode } = services.cardUtils;
    const status = cards.evaluate(normalizeCardCode(ctx.params.code));
    const cheapest = packages.cheapest();
    return { card: status, freePackageId: status.state === 'gratis' ? cheapest?.id ?? null : null };
  });

  // --- Ventas ---
  r.post('/api/sales', employee, (ctx) => ({ sale: sales.create(ctx.user, ctx.body) }));
  r.get('/api/sales/mine', employee, (ctx) => ({ sales: sales.recentForUser(ctx.user, ctx.query.get('search')) }));
  r.get('/api/sales/:id', (ctx) => ({ sale: sales.get(ctx.user, ctx.params.id) }));
  r.get('/api/sales/:id/ticket.pdf', (ctx) => {
    const sale = sales.get(ctx.user, ctx.params.id);
    const buffer = buildTicketPdf(sale);
    ctx.res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Length': buffer.length,
      'Content-Disposition': `attachment; filename="ticket-${sale.folio}.pdf"`,
      'Cache-Control': 'no-store',
    });
    ctx.res.end(buffer);
    return undefined;
  });

  // --- Cancelaciones ---
  r.post('/api/cancellations', employee, (ctx) => ({ request: cancellations.create(ctx.user, ctx.body) }));
  r.get('/api/cancellations', admin, (ctx) => ({
    requests: cancellations.list(ctx.query.get('status')),
    pending: cancellations.pendingCount(),
  }));
  r.post('/api/cancellations/:id/approve', admin, (ctx) => ({ request: cancellations.approve(ctx.user, ctx.params.id) }));
  r.post('/api/cancellations/:id/reject', admin, (ctx) => ({ request: cancellations.reject(ctx.user, ctx.params.id) }));

  // --- Reportes ---
  r.get('/api/reports/day', admin, (ctx) => ({ report: reports.daySummary(ctx.query.get('date') || undefined) }));
  r.get('/api/reports/range', admin, (ctx) => ({ report: reports.range(ctx.query.get('from'), ctx.query.get('to')) }));
  r.get('/api/reports/by-employee', admin, (ctx) => ({
    report: reports.salesByEmployee(ctx.query.get('date') || undefined),
  }));

  // --- Empleados ---
  r.get('/api/employees', admin, () => ({ employees: employees.list() }));
  r.get('/api/employees/:id', admin, (ctx) => ({ employee: employees.get(ctx.params.id) }));
  r.post('/api/employees', admin, (ctx) => ({ employee: employees.create(ctx.body) }));
  r.put('/api/employees/:id', admin, (ctx) => ({ employee: employees.update(ctx.params.id, ctx.body) }));
  r.delete('/api/employees/:id', admin, (ctx) => employees.remove(ctx.params.id));

  return r;
}
