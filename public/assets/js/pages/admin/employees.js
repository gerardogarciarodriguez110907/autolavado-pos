// Pantallas 22 y 30: Gestión de empleados.
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { formatShortDate, plural } from '../../core/format.js';
import { navigate } from '../../core/router.js';
import { adminLayout } from '../../layouts/layouts.js';
import { EmptyState, ErrorState, Loading, confirmDialog, toast } from '../../ui/components.js';

const formatPhone = (p) => (p && p.length === 10 ? `${p.slice(0, 2)} ${p.slice(2, 6)} ${p.slice(6)}` : p || '—');

export default function EmployeesPage(root) {
  const { outlet, cleanup } = adminLayout(root, '/admin/empleados');
  let employees = [];

  render(
    outlet,
    html`<h1 class="page-title">Empleados</h1>
      <p class="page-subtitle">Administra las cuentas de acceso de tu equipo.</p>
      <div class="toolbar">
        <span class="muted" data-count></span>
        <a class="btn btn-primary" href="/admin/empleados/nuevo" data-link>Registrar empleado</a>
      </div>
      <div class="card list-card" data-list></div>
      <div class="info-strip">
        <strong>Cuentas de uso interno</strong>
        <p>El empleado puede vender paquetes, registrar tarjetas y solicitar cancelaciones de sus ventas.</p>
      </div>`
  );

  async function load() {
    const box = $('[data-list]', outlet);
    render(box, Loading('Cargando empleados…'));
    try {
      ({ employees } = await api.employees());
      draw();
    } catch (err) {
      render(box, ErrorState(err.message));
    }
  }

  function draw() {
    const box = $('[data-list]', outlet);
    $('[data-count]', outlet).textContent = plural(employees.length, 'empleado registrado', 'empleados registrados');
    if (!employees.length) return render(box, EmptyState('Aún no hay empleados', 'Registra a tu equipo para que pueda iniciar sesión y vender.'));
    render(
      box,
      html`<div class="table-wrap" tabindex="0" role="region" aria-label="Tabla (se puede desplazar horizontalmente)"><table class="table">
        <thead><tr><th>Empleado / Usuario</th><th>Teléfono</th><th>Fecha de ingreso</th><th>Turno</th><th class="text-right">Acciones</th></tr></thead>
        <tbody>${employees.map(
          (e) => html`<tr>
            <td class="emp-cell"><strong>${e.fullName}</strong><span>${e.username}</span></td>
            <td>${formatPhone(e.phone)}</td>
            <td>${e.hireDate ? formatShortDate(e.hireDate) : '—'}</td>
            <td class="shift">${e.shift}</td>
            <td><div class="row-actions">
              <button class="btn btn-secondary btn-sm" type="button" data-edit="${e.id}">Editar</button>
              <button class="btn btn-link danger" type="button" data-remove="${e.id}">Dar de baja</button>
            </div></td>
          </tr>`
        )}</tbody></table></div>`
    );
  }

  const offs = [
    cleanup,
    on(outlet, 'click', '[data-edit]', (_, b) => navigate(`/admin/empleados/${b.dataset.edit}`)),
    on(outlet, 'click', '[data-remove]', async (_, b) => {
      const emp = employees.find((e) => e.id === Number(b.dataset.remove));
      const ok = await confirmDialog({
        title: '¿Dar de baja al empleado?',
        message: `${emp.fullName} ya no podrá iniciar sesión. Sus ventas registradas se conservan en los reportes.`,
        confirmLabel: 'Dar de baja',
        reference: emp.username,
        action: () => api.deleteEmployee(emp.id),
      });
      if (ok) {
        employees = employees.filter((e) => e.id !== emp.id);
        draw();
        toast('Empleado dado de baja correctamente');
      }
    }),
    on(outlet, 'click', '[data-action=retry]', load),
  ];
  load();
  return () => offs.forEach((f) => f());
}
