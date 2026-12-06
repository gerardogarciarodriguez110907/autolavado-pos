// Pantalla 14: Corte del día.
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { formatLongDate, formatMoney, formatTime, plural, todayKey } from '../../core/format.js';
import { adminLayout } from '../../layouts/layouts.js';
import { EmptyState, ErrorState, Loading } from '../../ui/components.js';

export default function DayCutPage(root) {
  const { outlet, cleanup } = adminLayout(root, '/admin/corte');
  let date = todayKey();

  render(
    outlet,
    html`<h1 class="page-title">Corte del día</h1>
      <p class="page-subtitle" data-subtitle></p>
      <div class="date-row">
        <span class="overline" data-day-label>Hoy</span>
        <label class="sr-only" for="cut-date">Fecha del corte</label>
        <input class="input" id="cut-date" type="date" value="${date}" max="${todayKey()}" />
        <div class="cut-actions"><button class="btn btn-secondary btn-sm" type="button" data-print>Imprimir corte</button></div>
      </div>
      <div data-content></div>`
  );

  async function load() {
    const today = date === todayKey();
    $('[data-subtitle]', outlet).textContent = today
      ? `Un vistazo a la operación de hoy, ${formatLongDate(date)}.`
      : `Operación del ${formatLongDate(date)}.`;
    $('[data-day-label]', outlet).textContent = today ? 'Hoy' : 'Fecha seleccionada';
    const box = $('[data-content]', outlet);
    render(box, Loading('Calculando el corte…'));
    try {
      const { report } = await api.dayReport(date);
      render(
        box,
        html`<div class="kpis three">
            <div class="card kpi"><div class="label">Ingresos totales del día</div><div class="value">${formatMoney(report.income)}</div><div class="hint">Cobro manual en efectivo · MXN</div></div>
            <div class="card kpi alt"><div class="label">Paquetes vendidos</div><div class="value">${report.packages}</div><div class="hint">${report.freeWashes > 0 ? `Incluye ${plural(report.freeWashes, 'lavado gratuito', 'lavados gratuitos')} por promoción` : 'Sin lavados gratuitos por promoción'}</div></div>
            <div class="card kpi danger"><div class="label">Ventas canceladas</div><div class="value">${report.cancellations.length}</div><div class="hint">${report.cancellations.length ? `${formatMoney(report.cancelledAmount)} excluidos de los ingresos` : 'Sin cancelaciones en esta fecha'}</div></div>
          </div>
          <h2 class="section-title" style="margin-top:40px">Desglose por empleado</h2>
          <p class="page-subtitle">Ventas vigentes del día. Las ventas canceladas no se incluyen en los totales.</p>
          <div class="split" style="margin-top:20px">
            <div class="card table-card">
              ${report.employees.length
                ? html`<div class="table-wrap" tabindex="0" role="region" aria-label="Tabla (se puede desplazar horizontalmente)"><table class="table">
                    <thead><tr><th>Empleado</th><th>Paquetes vendidos</th><th>Ingresos</th></tr></thead>
                    <tbody>${report.employees.map((e) => html`<tr><td>${e.name}</td><td>${e.packages}</td><td>${formatMoney(e.income)}</td></tr>`)}
                      <tr><td class="strong">Total general</td><td class="strong">${report.packages}</td><td class="strong">${formatMoney(report.income)}</td></tr>
                    </tbody></table></div>`
                : EmptyState('Sin ventas registradas', 'Todavía no hay ventas vigentes en esta fecha.')}
            </div>
            <aside class="info-card">
              <h3>Sobre este corte</h3>
              <p>Los ingresos corresponden al valor de los paquetes vendidos.</p>
              <p>El efectivo se recibe fuera del sistema.</p>
              <p>El lavado de promoción se registra con importe de $0.</p>
            </aside>
          </div>
          ${report.cancellations.length
            ? html`<h2 class="section-title" style="margin-top:40px">Cancelaciones aprobadas</h2>
              <p class="page-subtitle">Ventas del día que no cuentan en los ingresos, con quién las aprobó.</p>
              <div class="card table-card cancel-list"><div class="table-wrap" tabindex="0" role="region" aria-label="Tabla (se puede desplazar horizontalmente)"><table class="table">
                <thead><tr><th>Folio</th><th>Paquete</th><th>Importe</th><th>Vendió</th><th>Aprobó</th><th>Motivo</th></tr></thead>
                <tbody>${report.cancellations.map((c) => html`<tr><td class="folio">${c.folio}</td><td>${c.packageName.replace(/^Paquete \d+ · /, '')}${c.isFree ? ' (gratis)' : ''}</td><td>${formatMoney(c.amount)}</td><td>${c.employeeName}</td><td>${c.approverName ?? '—'}${c.resolvedAt ? html`<br /><span class="muted small">${formatTime(c.resolvedAt)}</span>` : ''}</td><td style="max-width:260px">${c.reason ?? '—'}</td></tr>`)}</tbody>
              </table></div></div>`
            : ''}`
      );
    } catch (err) {
      render(box, ErrorState(err.message));
    }
  }

  const offs = [
    cleanup,
    on(outlet, 'change', '#cut-date', (_, input) => {
      if (!input.value) return;
      date = input.value;
      load();
    }),
    on(outlet, 'click', '[data-action=retry]', load),
    on(outlet, 'click', '[data-print]', () => window.print()),
  ];
  load();
  return () => offs.forEach((f) => f());
}
