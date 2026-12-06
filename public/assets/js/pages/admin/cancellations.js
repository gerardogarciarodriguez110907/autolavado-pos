// Pantallas 17, 26 y variantes: Solicitudes de cancelación (aprobar / rechazar).
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { formatMoney, formatShortDate, formatTime } from '../../core/format.js';
import { adminLayout, refreshPendingBadge } from '../../layouts/layouts.js';
import { EmptyState, ErrorState, Loading, StatusPill, confirmDialog, toast } from '../../ui/components.js';

const FILTERS = [
  ['pendiente', 'Pendiente'],
  ['aprobada', 'Aprobada'],
  ['rechazada', 'Rechazada'],
  ['todas', 'Todas'],
];

export default function CancellationsPage(root) {
  const { outlet, cleanup } = adminLayout(root, '/admin/solicitudes');
  let filter = 'pendiente';
  let requests = [];
  // Las solicitudes resueltas en esta vista se mantienen visibles con su nuevo estado.
  const resolvedHere = new Map();

  render(
    outlet,
    html`<h1 class="page-title">Solicitudes de cancelación</h1>
      <p class="page-subtitle">Revisa los motivos antes de aprobar o rechazar una solicitud.</p>
      <div class="requests-head">
        <h2>Revisión de solicitudes</h2>
        <label class="sr-only" for="status-filter">Filtrar por estado</label>
        <select class="select" id="status-filter">${FILTERS.map(([v, l]) => html`<option value="${v}" ${v === filter ? 'selected' : ''}>${l}</option>`)}</select>
      </div>
      <div class="card requests" data-list></div>
      <div class="callout-danger">
        <strong>Aprobar una cancelación cambia el estado de la venta.</strong>
        <p>El importe se excluye de los reportes de ingresos. Rechazar la solicitud mantiene la venta vigente.</p>
      </div>`
  );

  async function load() {
    const box = $('[data-list]', outlet);
    render(box, Loading('Cargando solicitudes…'));
    try {
      const data = await api.cancellations(filter);
      requests = data.requests;
      if (filter === 'pendiente') {
        for (const r of resolvedHere.values()) if (!requests.some((x) => x.id === r.id)) requests.push(r);
        requests.sort((a, b) => a.id - b.id);
      }
      draw();
    } catch (err) {
      render(box, ErrorState(err.message));
    }
  }

  function draw() {
    const box = $('[data-list]', outlet);
    if (!requests.length) {
      render(box, EmptyState(filter === 'pendiente' ? 'No hay solicitudes pendientes' : 'No hay solicitudes con este estado', 'Cuando un empleado solicite una cancelación aparecerá aquí.'));
      return;
    }
    render(
      box,
      html`<div class="table-wrap" tabindex="0" role="region" aria-label="Tabla (se puede desplazar horizontalmente)"><table class="table">
        <thead><tr><th>Venta / importe</th><th>Empleado</th><th>Fecha</th><th>Paquete</th><th>Motivo</th><th>Resolución</th></tr></thead>
        <tbody>${requests.map(
          (r) => html`<tr>
            <td><div class="folio">${r.sale.folio}</div><div class="amount">${formatMoney(r.sale.amount)}</div>${StatusPill(r.status)}</td>
            <td>${r.employeeName}</td>
            <td>${formatShortDate(r.createdAt)}<br />${formatTime(r.createdAt)}</td>
            <td>${r.sale.packageName.replace(/^Paquete \d+ · /, '')}${r.sale.cardCode
              ? html`<div class="muted small">Tarjeta ${r.sale.cardCode}${r.sale.isFree ? ' · lavado gratis: al aprobar, el cliente conserva su beneficio' : ` · visita ${r.sale.visitNumber}`}</div>`
              : html`<div class="muted small">Sin tarjeta</div>`}</td>
            <td style="max-width:260px">${r.reason}</td>
            <td>${r.status === 'pendiente'
              ? html`<div class="actions">
                  <button class="btn btn-danger" type="button" data-approve="${r.id}">Aprobar</button>
                  <button class="btn btn-secondary" type="button" data-reject="${r.id}">Rechazar</button>
                </div>`
              : html`<span class="resolved">${r.status === 'aprobada' ? 'Venta cancelada' : 'Venta vigente'}${r.resolvedAt ? html`<br />${formatShortDate(r.resolvedAt)} ${formatTime(r.resolvedAt)}` : ''}</span>`}</td>
          </tr>`
        )}</tbody></table></div>`
    );
  }

  function replace(updated) {
    resolvedHere.set(updated.id, updated);
    requests = requests.map((r) => (r.id === updated.id ? updated : r));
    draw();
    refreshPendingBadge(root);
  }

  const offs = [
    cleanup,
    on(outlet, 'change', '#status-filter', (_, el) => {
      filter = el.value;
      resolvedHere.clear();
      load();
    }),
    on(outlet, 'click', '[data-approve]', async (_, btn) => {
      const req = requests.find((r) => r.id === Number(btn.dataset.approve));
      await confirmDialog({
        title: '¿Aprobar cancelación?',
        message: 'La venta se marcará como cancelada y su importe se excluirá de los ingresos. Esta acción no se puede deshacer.',
        confirmLabel: 'Aprobar cancelación',
        cancelLabel: 'Volver',
        reference: `${req.sale.folio} · ${formatMoney(req.sale.amount)}`,
        action: async () => {
          const { request } = await api.approveCancellation(req.id);
          replace(request);
          toast(
            request.benefitRestored
              ? `Cancelación aprobada. La venta ${request.sale.folio} quedó cancelada y el cliente conserva su lavado gratuito.`
              : `Cancelación aprobada. La venta ${request.sale.folio} quedó cancelada.`
          );
        },
      });
    }),
    // Rechazar también se confirma, igual que aprobar (heurísticas 3 y 4).
    on(outlet, 'click', '[data-reject]', async (_, btn) => {
      const req = requests.find((r) => r.id === Number(btn.dataset.reject));
      await confirmDialog({
        title: '¿Rechazar solicitud?',
        message: `La venta seguirá vigente y contará en los ingresos. Motivo del empleado: “${req.reason}”.`,
        confirmLabel: 'Rechazar solicitud',
        cancelLabel: 'Volver',
        tone: 'primary',
        reference: `${req.sale.folio} · ${formatMoney(req.sale.amount)} · ${req.employeeName}`,
        action: async () => {
          try {
            const { request } = await api.rejectCancellation(req.id);
            replace(request);
            toast(`Solicitud rechazada. La venta ${request.sale.folio} sigue vigente.`);
          } catch (err) {
            if (err.status === 409) load();
            throw err;
          }
        },
      });
    }),
    on(outlet, 'click', '[data-action=retry]', load),
  ];
  load();
  return () => offs.forEach((f) => f());
}
