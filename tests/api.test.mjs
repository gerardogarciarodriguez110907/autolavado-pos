// Pruebas de integración de la API: levantan el servidor real sobre una base de datos temporal.
// Ejecutar con: npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'autolavado-test-'));
process.env.AUTOLAVADO_DATA_DIR = tmp;
process.removeAllListeners('warning');

const { createApp } = await import('../src/app.js');
const { config } = await import('../src/config.js');

let server;
let db;
let base;

class Client {
  constructor() {
    this.cookies = new Map();
  }
  async req(method, url, body) {
    const headers = { cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join('; ') };
    if (body !== undefined) headers['content-type'] = 'application/json';
    const res = await fetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';');
      const [k, v] = pair.split('=');
      if (v === '') this.cookies.delete(k);
      else this.cookies.set(k, v);
    }
    const type = res.headers.get('content-type') || '';
    const data = type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data, headers: res.headers };
  }
  get(u) { return this.req('GET', u); }
  post(u, b = {}) { return this.req('POST', u, b); }
  put(u, b) { return this.req('PUT', u, b); }
  del(u) { return this.req('DELETE', u); }
  login(username, password, role = 'employee') {
    return this.post('/api/auth/login', { username, password, role });
  }
}

before(async () => {
  const app = createApp({ dbFile: config.dbFile, logger: { error() {} } });
  server = app.server;
  db = app.db;
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  db.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

const PIXEL_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

test('login: credenciales incorrectas, rol equivocado y sesión activa en el equipo', async () => {
  const c = new Client();
  let r = await c.login('ana.garcia', 'mala');
  assert.equal(r.status, 401);
  assert.equal(r.data.error, 'Usuario o contraseña incorrectos');

  r = await c.login('ana.garcia', 'empleado123', 'admin');
  assert.equal(r.status, 401, 'un empleado no entra por la pestaña de administrador');
  assert.match(r.data.error, /Esta cuenta es de Empleado/, 'el mensaje indica la pestaña correcta');
  r = await c.login('admin', 'mala', 'employee');
  assert.equal(r.data.error, 'Usuario o contraseña incorrectos', 'con contraseña incorrecta no se revela el rol');

  r = await c.post('/api/auth/login', { username: '', password: '' , role: 'employee'});
  assert.equal(r.status, 400);
  assert.ok(r.data.fields.username);

  r = await c.login('ana.garcia', 'empleado123');
  assert.equal(r.status, 200);
  assert.equal(r.data.user.fullName, 'Ana García');

  // Otro usuario en el mismo equipo (misma cookie de dispositivo) mientras Ana sigue activa.
  const other = new Client();
  other.cookies.set('al_device', c.cookies.get('al_device'));
  r = await other.login('luis.mendoza', 'empleado123');
  assert.equal(r.status, 409);
  assert.match(r.data.error, /^Ya hay una sesión activa en este equipo: Ana García \(desde las \d{2}:\d{2}\)/);

  r = await c.post('/api/auth/logout');
  assert.equal(r.status, 200);
  r = await c.get('/api/auth/me');
  assert.equal(r.status, 401);
  r = await other.login('luis.mendoza', 'empleado123');
  assert.equal(r.status, 200, 'tras cerrar sesión el equipo queda libre');
  await other.post('/api/auth/logout');
});

test('permisos: un empleado no accede a rutas de administración', async () => {
  const c = new Client();
  await c.login('carlos.ruiz', 'empleado123');
  assert.equal((await c.get('/api/reports/day')).status, 403);
  assert.equal((await c.get('/api/employees')).status, 403);
  assert.equal((await c.post('/api/packages', {})).status, 403);
  await c.post('/api/auth/logout');
  assert.equal((await new Client().get('/api/packages')).status, 401);
});

test('ventas con y sin tarjeta, ciclo completo de 5 visitas y lavado gratuito', async () => {
  const c = new Client();
  await c.login('ana.garcia', 'empleado123');
  const pk = (await c.get('/api/packages')).data.packages;
  assert.equal(pk.length, 6);

  let r = await c.post('/api/sales', { packageId: 0, hasCard: false });
  assert.equal(r.status, 400);

  r = await c.post('/api/sales', { packageId: pk[1].id, hasCard: false });
  assert.equal(r.status, 200);
  assert.match(r.data.sale.folio, /^AV-\d{4}$/);
  assert.equal(r.data.sale.amount, 100);
  assert.equal(r.data.sale.cardCode, null);

  r = await c.get('/api/cards/XX-1');
  assert.equal(r.status, 400);
  r = await c.get('/api/cards/AL-0031');
  assert.equal(r.data.card.state, 'nueva');

  for (let i = 1; i <= 4; i++) {
    r = await c.post('/api/sales', { packageId: pk[1].id, hasCard: true, cardCode: 'al-0031' });
    assert.equal(r.status, 200);
    assert.equal(r.data.sale.visitNumber, i);
    assert.equal(r.data.sale.cardCode, 'AL-0031');
  }
  r = await c.get('/api/cards/AL-0031');
  assert.equal(r.data.card.state, 'gratis');
  assert.equal(r.data.freePackageId, pk[0].id);

  r = await c.post('/api/sales', { packageId: pk[2].id, hasCard: true, cardCode: 'AL-0031' });
  assert.equal(r.status, 400, 'el lavado gratis solo aplica al paquete más económico');

  r = await c.post('/api/sales', { packageId: pk[0].id, hasCard: true, cardCode: 'AL-0031' });
  assert.equal(r.status, 200);
  assert.equal(r.data.sale.amount, 0);
  assert.equal(r.data.sale.isFree, true);
  assert.equal(r.data.sale.visitNumber, 5);

  const freeSaleId = r.data.sale.id;
  r = await c.get('/api/cards/AL-0031');
  assert.equal(r.data.card.state, 'reinicio');

  const pdf = await c.get(`/api/sales/${freeSaleId}/ticket.pdf`);
  assert.equal(pdf.status, 200);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.equal(pdf.data.subarray(0, 5).toString(), '%PDF-');
  await c.post('/api/auth/logout');
});

test('tarjeta con periodo vencido reinicia el conteo', async () => {
  db.prepare(`INSERT INTO cards (code, period_start, created_at) VALUES ('AL-0024', '2020-01-01 10:00:00', '2020-01-01 10:00:00')`).run();
  const c = new Client();
  await c.login('ana.garcia', 'empleado123');
  let r = await c.get('/api/cards/AL-0024');
  assert.equal(r.data.card.state, 'vencida');
  const pk = (await c.get('/api/packages')).data.packages;
  r = await c.post('/api/sales', { packageId: pk[1].id, hasCard: true, cardCode: 'AL-0024' });
  assert.equal(r.data.sale.visitNumber, 1);
  r = await c.get('/api/cards/AL-0024');
  assert.equal(r.data.card.state, 'vigente');
  assert.equal(r.data.card.visits, 1);
  await c.post('/api/auth/logout');
});

test('solicitud de cancelación: motivo obligatorio, aprobación y exclusión de reportes', async () => {
  const emp = new Client();
  await emp.login('luis.mendoza', 'empleado123');
  const pk = (await emp.get('/api/packages')).data.packages;
  const sale = (await emp.post('/api/sales', { packageId: pk[5].id, hasCard: false })).data.sale;
  const sale2 = (await emp.post('/api/sales', { packageId: pk[0].id, hasCard: false })).data.sale;

  let r = await emp.post('/api/cancellations', { saleId: sale.id, reason: '   ' });
  assert.equal(r.status, 400);
  assert.equal(r.data.fields.reason, 'El motivo de la cancelación es obligatorio.');

  r = await emp.post('/api/cancellations', { saleId: sale.id, reason: 'Se registró la misma venta dos veces por error.' });
  assert.equal(r.status, 200);
  const reqId = r.data.request.id;
  r = await emp.post('/api/cancellations', { saleId: sale.id, reason: 'Otra solicitud para la misma venta.' });
  assert.equal(r.status, 409);
  r = await emp.post('/api/cancellations', { saleId: sale2.id, reason: 'Cliente cambió de paquete.' });
  const reqId2 = r.data.request.id;

  const mine = (await emp.get('/api/sales/mine')).data.sales;
  assert.equal(mine.find((s) => s.id === sale.id).status, 'pendiente');
  assert.equal((await emp.get(`/api/sales/mine?search=${sale.folio}`)).data.sales.length, 1);

  // Ana no puede cancelar la venta de Luis
  const ana = new Client();
  await ana.login('ana.garcia', 'empleado123');
  assert.equal((await ana.post('/api/cancellations', { saleId: sale2.id, reason: 'Quiero cancelar una venta ajena.' })).status, 403);
  assert.equal((await ana.get(`/api/sales/${sale2.id}`)).status, 403);

  const adm = new Client();
  await adm.login('admin', 'admin123', 'admin');
  const before = (await adm.get('/api/reports/day')).data.report;

  r = await adm.get('/api/cancellations?status=pendiente');
  assert.equal(r.data.pending, 2);
  r = await adm.post(`/api/cancellations/${reqId}/approve`);
  assert.equal(r.data.request.status, 'aprobada');
  assert.equal(r.data.request.sale.status, 'cancelada');
  assert.equal((await adm.post(`/api/cancellations/${reqId}/approve`)).status, 409);
  r = await adm.post(`/api/cancellations/${reqId2}/reject`);
  assert.equal(r.data.request.status, 'rechazada');

  const afterReport = (await adm.get('/api/reports/day')).data.report;
  assert.equal(afterReport.income, before.income - 250);
  assert.equal(afterReport.packages, before.packages - 1);

  const byEmp = (await adm.get('/api/reports/by-employee')).data.report;
  const luis = byEmp.employees.find((e) => e.name === 'Luis Mendoza');
  assert.equal(luis.sales.find((s) => s.id === sale.id).status, 'cancelada');
  assert.equal(luis.sales.find((s) => s.id === sale2.id).status, 'vigente');
});

test('reportes por rango: validación y días sin ventas', async () => {
  const adm = new Client();
  await adm.login('admin', 'admin123', 'admin');
  let r = await adm.get('/api/reports/range?from=2026-11-17&to=2026-11-11');
  assert.equal(r.status, 400);
  assert.ok(r.data.fields.to);
  r = await adm.get('/api/reports/range?from=2026-11-11&to=2026-11-17');
  assert.equal(r.status, 200);
  assert.equal(r.data.report.days.length, 7);
  r = await adm.get('/api/reports/range?from=2026-02-30&to=2026-03-01');
  assert.equal(r.status, 400);
});

test('CRUD de paquetes con fotografía y precio histórico conservado', async () => {
  const adm = new Client();
  await adm.login('admin', 'admin123', 'admin');
  let r = await adm.post('/api/packages', { name: '', description: '', price: '' });
  assert.equal(r.status, 400);
  assert.ok(r.data.fields.name && r.data.fields.description && r.data.fields.price);

  r = await adm.post('/api/packages', { name: 'Paquete 7 · Premium', description: 'Lavado completo, cera y detalle interior.', price: 280, image: PIXEL_PNG });
  assert.equal(r.status, 200);
  const created = r.data.package;
  assert.match(created.imageUrl, /^\/uploads\//);
  const img = await adm.get(created.imageUrl);
  assert.equal(img.status, 200);

  r = await adm.post('/api/packages', { name: 'paquete 7 · premium', description: 'x', price: 10, image: PIXEL_PNG });
  assert.equal(r.status, 409);

  // Venta con precio original y luego cambio de precio
  const emp = new Client();
  await emp.login('carlos.ruiz', 'empleado123');
  const sale = (await emp.post('/api/sales', { packageId: created.id, hasCard: false })).data.sale;
  r = await adm.put(`/api/packages/${created.id}`, { name: 'Paquete 7 · Premium', description: 'Nuevo', price: 300 });
  assert.equal(r.data.package.price, 300);
  assert.equal((await emp.get(`/api/sales/${sale.id}`)).data.sale.amount, 280, 'la venta conserva el precio original');

  r = await adm.del(`/api/packages/${created.id}`);
  assert.equal(r.status, 200);
  const list = (await adm.get('/api/packages')).data.packages;
  assert.ok(!list.some((p) => p.id === created.id));
  assert.equal((await emp.get(`/api/sales/${sale.id}`)).data.sale.packageName, 'Paquete 7 · Premium');
});

test('promoción: validación y actualización', async () => {
  const adm = new Client();
  await adm.login('admin', 'admin123', 'admin');
  let r = await adm.put('/api/promotion', { visitsRequired: 1, periodDays: 0 });
  assert.equal(r.status, 400);
  assert.ok(r.data.fields.visitsRequired);
  r = await adm.put('/api/promotion', { visitsRequired: 6, periodDays: 45 });
  assert.equal(r.data.promotion.visitsRequired, 6);
  r = await adm.put('/api/promotion', { visitsRequired: 5, periodDays: 30 });
  assert.equal(r.data.promotion.periodDays, 30);
});

test('empleados: alta, validaciones, edición y baja', async () => {
  const adm = new Client();
  await adm.login('admin', 'admin123', 'admin');
  let r = await adm.post('/api/employees', { username: 'ana.garcia', password: '123', fullName: '', phone: '55', hireDate: '2026-13-01', shift: 'Noche' });
  assert.equal(r.status, 400);
  for (const f of ['password', 'fullName', 'phone', 'hireDate', 'shift']) assert.ok(r.data.fields[f], f);

  r = await adm.post('/api/employees', { username: 'ana.garcia', password: '12345678', fullName: 'X', phone: '5512345678', hireDate: '2026-11-17', shift: 'Vespertino' });
  assert.equal(r.status, 409);

  r = await adm.post('/api/employees', { username: 'sofia.hernandez', password: 'sofia2026', fullName: 'Sofía Hernández', phone: '55 5678 9014', hireDate: '2026-11-17', shift: 'Vespertino' });
  assert.equal(r.status, 200);
  const id = r.data.employee.id;
  assert.equal(r.data.employee.phone, '5556789014');

  const sofia = new Client();
  assert.equal((await sofia.login('sofia.hernandez', 'sofia2026')).status, 200);
  await sofia.post('/api/auth/logout');

  r = await adm.put(`/api/employees/${id}`, { fullName: 'Sofía Hernández R.', phone: '5556789014', hireDate: '2026-11-17', shift: 'Matutino' });
  assert.equal(r.data.employee.shift, 'Matutino');

  r = await adm.del(`/api/employees/${id}`);
  assert.equal(r.status, 200);
  assert.equal((await new Client().login('sofia.hernandez', 'sofia2026')).status, 401);
});

test('archivos estáticos y SPA', async () => {
  const c = new Client();
  let r = await fetch(base + '/');
  assert.equal(r.status, 200);
  r = await fetch(base + '/admin/corte');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /text\/html/);
  r = await fetch(base + '/assets/../../server.js');
  assert.notEqual((await r.text()).includes('createApp'), true);
  void c;
});

test('mejoras de usabilidad: código de tarjeta flexible y motivo mínimo', async () => {
  const c = new Client();
  await c.login('ana.garcia', 'empleado123');
  for (const variant of ['al0077', 'AL 0077', '77', 'AL-77']) {
    const r = await c.get(`/api/cards/${encodeURIComponent(variant)}`);
    assert.equal(r.status, 200, `acepta la variante ${variant}`);
    assert.equal(r.data.card.code, 'AL-0077');
  }
  assert.equal((await c.get('/api/cards/ABC')).status, 400);

  const pk = (await c.get('/api/packages')).data.packages;
  const sale = (await c.post('/api/sales', { packageId: pk[1].id, hasCard: false })).data.sale;
  const r = await c.post('/api/cancellations', { saleId: sale.id, reason: 'x' });
  assert.equal(r.status, 400);
  assert.equal(r.data.fields.reason, 'Explica el motivo con al menos 10 caracteres.');
  await c.post('/api/auth/logout');
});

test('cancelar un lavado gratuito devuelve el beneficio y el corte muestra la cancelación', async () => {
  const emp = new Client();
  await emp.login('carlos.ruiz', 'empleado123');
  const pk = (await emp.get('/api/packages')).data.packages;
  for (let i = 0; i < 4; i++) await emp.post('/api/sales', { packageId: pk[1].id, hasCard: true, cardCode: 'AL-0500' });
  const free = (await emp.post('/api/sales', { packageId: pk[0].id, hasCard: true, cardCode: 'AL-0500' })).data.sale;
  assert.equal(free.isFree, true);
  assert.equal((await emp.get('/api/cards/AL-0500')).data.card.state, 'reinicio');

  const req = (await emp.post('/api/cancellations', { saleId: free.id, reason: 'El cliente se fue antes del servicio.' })).data.request;

  const adm = new Client();
  await adm.login('admin', 'admin123', 'admin');
  const promo = (await adm.get('/api/promotion')).data.promotion;
  assert.ok(promo.activeCards >= 1, 'informa cuántas tarjetas tienen un ciclo en curso');

  const r = await adm.post(`/api/cancellations/${req.id}/approve`);
  assert.equal(r.data.request.benefitRestored, true);
  const card = (await emp.get('/api/cards/AL-0500')).data.card;
  assert.equal(card.state, 'gratis', 'el cliente conserva su lavado gratuito');
  assert.equal(card.visits, 4);

  const report = (await adm.get('/api/reports/day')).data.report;
  const row = report.cancellations.find((x) => x.folio === free.folio);
  assert.ok(row, 'el corte lista las ventas canceladas del día');
  assert.equal(row.approverName, 'María López');
  assert.equal(row.isFree, true);
  await emp.post('/api/auth/logout');
  await adm.post('/api/auth/logout');
});

test('consulta de tarjeta: visitas totales, faltantes y fecha límite del periodo', async () => {
  const c = new Client();
  await c.login('ana.garcia', 'empleado123');
  let card = (await c.get('/api/cards/AL-0900')).data.card;
  assert.equal(card.state, 'nueva');
  assert.equal(card.totalVisits, 0);
  assert.equal(card.visitsToFree, 4);
  assert.equal(card.daysLeft, 30);
  assert.match(card.deadline, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);

  const pk = (await c.get('/api/packages')).data.packages;
  for (let i = 0; i < 2; i++) await c.post('/api/sales', { packageId: pk[1].id, hasCard: true, cardCode: 'AL-0900' });
  card = (await c.get('/api/cards/AL-0900')).data.card;
  assert.equal(card.state, 'vigente');
  assert.equal(card.visits, 2);
  assert.equal(card.visitsToFree, 2, 'faltan 2 visitas pagadas antes del lavado gratis');
  assert.equal(card.totalVisits, 2);
  const start = new Date(card.periodStart.replace(' ', 'T'));
  const deadline = new Date(card.deadline.replace(' ', 'T'));
  assert.equal(Math.round((deadline - start) / 86400000), 30, 'la fecha límite es el inicio del periodo + 30 días');
  await c.post('/api/auth/logout');
});

test('dar tarjeta nueva: asigna el siguiente número libre y la primera venta cuenta como visita 1', async () => {
  const c = new Client();
  await c.login('ana.garcia', 'empleado123');
  const first = (await c.post('/api/cards')).data.card;
  const second = (await c.post('/api/cards')).data.card;
  assert.match(first.code, /^AL-\d{4}$/);
  assert.notEqual(first.code, second.code, 'cada tarjeta entregada tiene un número distinto');
  assert.equal(first.state, 'nueva');
  assert.equal(first.exists, true);

  const pk = (await c.get('/api/packages')).data.packages;
  const sale = (await c.post('/api/sales', { packageId: pk[1].id, hasCard: true, cardCode: first.code })).data.sale;
  assert.equal(sale.visitNumber, 1);
  const after = (await c.get(`/api/cards/${first.code}`)).data.card;
  assert.equal(after.state, 'vigente');
  assert.equal(after.visits, 1);

  const adm = new Client();
  await adm.login('admin', 'admin123', 'admin');
  assert.equal((await adm.post('/api/cards')).status, 403, 'solo la caja entrega tarjetas');
  await adm.post('/api/auth/logout');
  await c.post('/api/auth/logout');
});

test('al 100: búsqueda por paquete u hora, tarjeta en solicitudes y PDF con idioma y título', async () => {
  const emp = new Client();
  await emp.login('luis.mendoza', 'empleado123');
  const pk = (await emp.get('/api/packages')).data.packages;
  const sale = (await emp.post('/api/sales', { packageId: pk[2].id, hasCard: true, cardCode: 'AL-0950' })).data.sale;

  let found = (await emp.get('/api/sales/mine?search=encerado')).data.sales;
  assert.ok(found.some((s) => s.id === sale.id), 'encuentra por nombre de paquete');
  const hour = sale.createdAt.slice(11, 16);
  found = (await emp.get(`/api/sales/mine?search=${encodeURIComponent(hour)}`)).data.sales;
  assert.ok(found.some((s) => s.id === sale.id), 'encuentra por hora');
  found = (await emp.get('/api/sales/mine?search=%25')).data.sales;
  assert.ok(Array.isArray(found), 'los comodines no rompen la búsqueda');

  const req = (await emp.post('/api/cancellations', { saleId: sale.id, reason: 'Se registró con la tarjeta equivocada.' })).data.request;
  assert.equal(req.sale.cardCode, 'AL-0950');
  assert.equal(req.sale.isFree, false);
  assert.equal(req.sale.visitNumber, 1);

  const pdf = await emp.get(`/api/sales/${sale.id}/ticket.pdf`);
  const text = pdf.data.toString('latin1');
  assert.match(text, /\/Lang \(es-MX\)/);
  assert.ok(text.includes(`/Title (Ticket ${sale.folio}`), "el PDF lleva el título del ticket");
  assert.match(text, /\/Info \d+ 0 R/);
  await emp.post('/api/auth/logout');
});
