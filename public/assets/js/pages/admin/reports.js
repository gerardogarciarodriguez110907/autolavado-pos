// Pantalla 15: Reporte por fechas.
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { formatMoney, formatRange, formatWeekdayDate, shiftDays, todayKey } from '../../core/format.js';
import { adminLayout } from '../../layouts/layouts.js';
import { ErrorState, Field, Loading, clearFieldErrors, setLoading, showFieldErrors } from '../../ui/components.js';

export default function ReportsPage(root) {
  const { outlet, cleanup } = adminLayout(root, '/admin/reportes');
  const to = todayKey();
  const from = shiftDays(to, -6);

  render(
    outlet,
    html`<h1 class="page-title">Reportes</h1>
      <p class="page-subtitle">Consulta los ingresos y paquetes vendidos de un periodo.</p>
      <form class="filters" novalidate>
        ${Field({ name: 'from', label: 'Fecha inicial', type: 'date', value: from, attrs: `max="${to}"` })}
        ${Field({ name: 'to', label: 'Fecha final', type: 'date', value: to, attrs: `max="${to}"` })}
        <button class="btn btn-primary" type="submit">Consultar reporte</button>
      </form>
      <div data-content></div>`
  );

  const form = $('form', outlet);
  let lastReport = null;

  async function load(btn) {
    clearFieldErrors(form);
    const values = { from: form.from.value, to: form.to.value };
    const errors = {};
    if (!values.from) errors.from = 'Indica la fecha inicial.';
    if (!values.to) errors.to = 'Indica la fecha final.';
    if (!errors.from && !errors.to && values.from > values.to) errors.to = 'La fecha final debe ser igual o posterior a la inicial.';
    if (Object.keys(errors).length) return showFieldErrors(form, errors);

    const box = $('[data-content]', outlet);
    render(box, Loading('Generando reporte…'));
    setLoading(btn, true, 'Consultando…');
    try {
      const { report } = await api.rangeReport(values.from, values.to);
      lastReport = report;
      render(
        box,
        html`<div class="range-head"><h2>Resumen del periodo</h2><span>${formatRange(report.from, report.to, report.days.length)}</span>
            <button class="btn btn-secondary btn-sm" type="button" data-csv style="margin-left:auto">Descargar CSV (Excel)</button></div>
          <div class="card report-card"><div class="table-wrap" tabindex="0" role="region" aria-label="Tabla (se puede desplazar horizontalmente)"><table class="table">
            <thead><tr><th>Fecha</th><th>Paquetes vendidos</th><th>Ingresos totales</th></tr></thead>
            <tbody>${report.days.map((d) => html`<tr><td>${formatWeekdayDate(d.date)}</td><td>${d.packages}</td><td>${formatMoney(d.income)}</td></tr>`)}</tbody>
            <tfoot><tr><td>Total general</td><td>${report.totalPackages}</td><td>${formatMoney(report.totalIncome)}</td></tr></tfoot>
          </table></div></div>
          ${report.totalPackages === 0 ? html`<p class="page-subtitle" style="margin-top:14px">No hay ventas vigentes en este periodo.</p>` : ''}`
      );
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length) {
        showFieldErrors(form, err.fields);
        render(box, '');
      } else {
        render(box, ErrorState(err.message));
      }
    } finally {
      setLoading(btn, false);
    }
  }

  // Exporta el reporte para abrirlo en Excel (heurística 7: flexibilidad y eficiencia).
  function downloadCsv() {
    if (!lastReport) return;
    const rows = [['Fecha', 'Paquetes vendidos', 'Ingresos (MXN)'], ...lastReport.days.map((d) => [d.date, d.packages, d.income]),
      ['Total general', lastReport.totalPackages, lastReport.totalIncome]];
    const csv = '﻿' + rows.map((r) => r.join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `reporte-${lastReport.from}-a-${lastReport.to}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const offs = [
    cleanup,
    on(outlet, 'click', '[data-csv]', downloadCsv),
    on(outlet, 'submit', 'form', (e) => {
      e.preventDefault();
      load($('button[type=submit]', form));
    }),
    on(outlet, 'click', '[data-action=retry]', () => load($('button[type=submit]', form))),
  ];
  load($('button[type=submit]', form));
  return () => offs.forEach((f) => f());
}
