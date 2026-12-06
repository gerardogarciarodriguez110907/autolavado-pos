// Pantalla 16: Ventas por empleado.
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { formatMoney, formatTime, plural, todayKey } from '../../core/format.js';
import { adminLayout } from '../../layouts/layouts.js';
import { EmptyState, ErrorState, Field, Loading, StatusPill, setLoading, showFieldErrors } from '../../ui/components.js';

export default function SalesByEmployeePage(root) {
  const { outlet, cleanup } = adminLayout(root, '/admin/ventas-empleado');
  const today = todayKey();

  render(
    outlet,
    html`<h1 class="page-title">Ventas por empleado</h1>
      <p class="page-subtitle">Revisa el detalle de ventas de cada integrante del equipo.</p>
      <form class="filters" novalidate>
        ${Field({ name: 'date', label: 'Fecha de consulta', type: 'date', value: today, attrs: `max="${today}"` })}
        <button class="btn btn-primary" type="submit">Consultar ventas</button>
        <span class="summary-text" data-total></span>
      </form>
      <div data-content></div>`
  );
  const form = $('form', outlet);

  async function load() {
    const btn = $('button[type=submit]', form);
    if (!form.date.value) return showFieldErrors(form, { date: 'Indica la fecha de consulta.' });
    const box = $('[data-content]', outlet);
    render(box, Loading('Consultando ventas…'));
    setLoading(btn, true, 'Consultando…');
    try {
      const { report } = await api.byEmployeeReport(form.date.value);
      $('[data-total]', outlet).textContent = `${plural(report.totalPackages, 'paquete', 'paquetes')} · ${formatMoney(report.totalIncome)} de ingresos`;
      if (!report.employees.length) {
        render(box, html`<div class="card" style="margin-top:24px">${EmptyState('Sin ventas en esta fecha', 'Elige otra fecha para consultar el detalle.')}</div>`);
        return;
      }
      render(
        box,
        html`${report.employees.map(
          (e) => html`<section class="card employee-group">
            <div class="group-head"><h3>${e.name}</h3><span>${plural(e.packages, 'paquete', 'paquetes')} · ${formatMoney(e.income)}</span></div>
            <div class="table-wrap" tabindex="0" role="region" aria-label="Tabla (se puede desplazar horizontalmente)"><table class="table">
              <thead><tr><th>Folio</th><th>Hora</th><th>Paquete</th><th>Precio</th><th>Estado</th></tr></thead>
              <tbody>${e.sales.map(
                (s) => html`<tr>
                  <td class="folio">${s.folio}</td>
                  <td>${formatTime(s.createdAt)}</td>
                  <td>${s.packageName.replace(/^Paquete \d+ · /, '')}${s.isFree ? ' · Promoción' : ''}</td>
                  <td>${formatMoney(s.amount)}</td>
                  <td>${StatusPill(s.status)}</td>
                </tr>`
              )}</tbody>
            </table></div>
          </section>`
        )}`
      );
    } catch (err) {
      $('[data-total]', outlet).textContent = '';
      if (err.fields?.date) showFieldErrors(form, err.fields);
      render(box, ErrorState(err.message));
    } finally {
      setLoading(btn, false);
    }
  }

  const offs = [
    cleanup,
    on(outlet, 'submit', 'form', (e) => {
      e.preventDefault();
      load();
    }),
    on(outlet, 'click', '[data-action=retry]', load),
  ];
  load();
  return () => offs.forEach((f) => f());
}
