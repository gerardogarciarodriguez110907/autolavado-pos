// Carga ventas de ejemplo de los últimos 7 días para explorar reportes y cortes.
// Uso: npm run seed:demo        (solo si la base no tiene ventas)
//      npm run seed:demo -- --force   (agrega ventas aunque ya existan)
process.removeAllListeners('warning');
const { openDatabase, transaction } = await import('../src/db/database.js');
const { toLocalDateTime, addDays } = await import('../src/lib/dates.js');
const { config } = await import('../src/config.js');

const db = openDatabase();
const force = process.argv.includes('--force');
const existing = db.prepare('SELECT COUNT(*) AS n FROM sales').get().n;
if (existing > 0 && !force) {
  console.log(`\n  La base ya tiene ${existing} ventas. No se agregaron datos de ejemplo.`);
  console.log('  Usa "npm run seed:demo -- --force" para agregarlas de todos modos.\n');
  process.exit(0);
}

// Generador pseudoaleatorio determinista para obtener siempre los mismos datos.
let seed = 20261117;
const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

const employees = db.prepare(`SELECT id, full_name FROM users WHERE role = 'employee' AND active = 1`).all();
const packages = db.prepare('SELECT * FROM packages WHERE active = 1 ORDER BY id').all();
if (!employees.length || !packages.length) {
  console.error('Se necesitan empleados y paquetes activos para generar datos de ejemplo.');
  process.exit(1);
}

const insertSale = db.prepare(
  `INSERT INTO sales (user_id, package_id, package_name, list_price_cents, amount_cents, card_id, visit_number, visits_required, is_free, status, created_at)
   VALUES (?, ?, ?, ?, ?, NULL, NULL, NULL, 0, 'vigente', ?)`
);
const setFolio = db.prepare('UPDATE sales SET folio = ? WHERE id = ?');
const insertRequest = db.prepare(
  'INSERT INTO cancellation_requests (sale_id, requested_by, reason, created_at) VALUES (?, ?, ?, ?)'
);

let count = 0;
const lastSaleByEmployee = new Map();
transaction(db, () => {
  const today = new Date();
  for (let back = 6; back >= 0; back--) {
    const day = addDays(new Date(today.getFullYear(), today.getMonth(), today.getDate()), -back);
    const perDay = back === 0 ? 12 : 40 + Math.floor(rand() * 25);
    for (let i = 0; i < perDay; i++) {
      const minutes = 8 * 60 + Math.floor((i / perDay) * 11 * 60) + Math.floor(rand() * 10);
      const when = new Date(day.getTime() + minutes * 60000);
      if (when > today) break;
      const emp = pick(employees);
      const pkg = pick(packages);
      const r = insertSale.run(emp.id, pkg.id, pkg.name, pkg.price_cents, pkg.price_cents, toLocalDateTime(when));
      const id = Number(r.lastInsertRowid);
      setFolio.run(`AV-${String(id).padStart(4, '0')}`, id);
      lastSaleByEmployee.set(emp.id, { id, when });
      count++;
    }
  }
  // Dos solicitudes pendientes de ejemplo, como en el diseño.
  const reasons = ['El cliente solicitó cambiar el paquete antes de iniciar el servicio.', 'Se registró la misma venta dos veces por error.'];
  [...lastSaleByEmployee.entries()].slice(0, 2).forEach(([userId, sale], i) => {
    insertRequest.run(sale.id, userId, reasons[i], toLocalDateTime(new Date(sale.when.getTime() + 60000)));
  });
});

console.log(`\n  Se agregaron ${count} ventas de ejemplo y 2 solicitudes de cancelación pendientes.`);
console.log(`  Base de datos: ${config.dbFile}\n`);
db.close();
