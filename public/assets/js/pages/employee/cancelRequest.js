// Pantallas 11–13 y 28: Solicitar cancelación de venta.
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { formatMoney, formatShortDate, formatTime } from '../../core/format.js';
import { employeeLayout } from '../../layouts/layouts.js';
import { EmptyState, ErrorState, Loading, StatusPill, clearFieldErrors, setLoading, showFieldErrors, toast } from '../../ui/components.js';
import { icons } from '../../ui/icons.js';
import { openTicket } from './ticket.js';

const MIN_REASON = 10;

export default function CancelRequestPage(root) {
  const { outlet, cleanup } = employeeLayout(root, { variant: 'cancel' });
  const state = { sales: [], selectedId: null, search: '', reason: '', loading: true, error: null, sentFor: null };
  let searchTimer = null;

  render(
    outlet,
    html`<a class="back-link" href="/venta" data-link>${icons.arrowLeft()} Volver a la venta</a>
      <h1 class="page-title" style="margin-top:20px">Solicitar cancelación de venta</h1>
      <p class="page-subtitle">Selecciona una venta y explica el motivo. El administrador revisará tu solicitud.</p>
      <div class="two-col">
        <section class="card panel">
          <h2>Tus ventas recientes</h2>
          <div class="search"><label class="sr-only" for="search">Buscar por folio, paquete u hora</label>
            <input class="input" id="search" type="search" placeholder="Buscar por folio, paquete u hora (ej. encerado, 14:3)" autocomplete="off" maxlength="40" /></div>
          <div data-list></div>
        </section>
        <section class="card panel" data-detail></section>
      </div>`
  );

  const selected = () => state.sales.find((s) => s.id === state.selectedId) || null;

  async function load() {
    state.loading = true;
    drawList();
    try {
      const { sales } = await api.mySales(state.search);
      state.sales = sales;
      state.error = null;
      if (!state.selectedId) {
        state.selectedId = sales.find((s) => s.status === 'vigente')?.id ?? null;
      }
    } catch (err) {
      state.error = err.message;
    }
    state.loading = false;
    drawList();
    drawDetail();
  }

  function drawList() {
    const box = $('[data-list]', outlet);
    if (state.loading) return render(box, Loading('Cargando tus ventas…'));
    if (state.error) return render(box, ErrorState(state.error));
    if (!state.sales.length) {
      return render(box, state.search ? EmptyState('Sin resultados', `No encontramos ventas que coincidan con “${state.search}”.`) : EmptyState('Aún no tienes ventas registradas', 'Tus ventas aparecerán aquí para que puedas solicitar su cancelación.'));
    }
    render(
      box,
      html`<div class="table-wrap" tabindex="0" role="region" aria-label="Tabla (se puede desplazar horizontalmente)"><table class="table" role="grid" aria-label="Tus ventas recientes. Usa Enter para elegir una venta.">
        <thead><tr><th>Folio</th><th>Hora</th><th>Paquete</th><th>Importe</th><th>Estado</th><th><span class="sr-only">Ticket</span></th></tr></thead>
        <tbody>${state.sales.map((s) => {
          const selectable = s.status === 'vigente';
          return html`<tr class="${selectable ? 'is-selectable' : 'is-disabled'} ${s.id === state.selectedId ? 'is-selected' : ''}" data-sale="${s.id}" tabindex="0" aria-selected="${String(s.id === state.selectedId)}">
            <td class="folio">${s.folio}</td>
            <td title="${formatShortDate(s.createdAt)}">${formatTime(s.createdAt)}</td>
            <td>${s.packageName.replace(/^Paquete \d+ · /, '')}</td>
            <td>${formatMoney(s.amount)}</td>
            <td>${StatusPill(s.status)}</td>
            <td><button class="btn btn-link" type="button" data-ticket="${s.id}" aria-label="Ver ticket ${s.folio}">Ticket</button></td>
          </tr>`;
        })}</tbody></table></div>`
    );
  }

  function drawDetail() {
    const box = $('[data-detail]', outlet);
    const sale = selected();
    const sent = sale && state.sentFor === sale.id;
    render(
      box,
      html`<h2>Detalle de la solicitud</h2>
        ${sale
          ? html`<div class="detail-box">
              <div class="l1">${sale.folio} · ${formatShortDate(sale.createdAt)}, ${formatTime(sale.createdAt)}</div>
              <div class="l2">${sale.packageName}</div>
              <div class="l3">Importe: ${formatMoney(sale.amount)}</div>
            </div>`
          : html`<div class="detail-box"><div class="l3">Selecciona una venta vigente de la lista.</div></div>`}
        <form class="request-form" novalidate>
          <div class="field" data-field="reason">
            <label class="field-label" for="reason">Motivo de la cancelación *</label>
            <textarea class="textarea" id="reason" name="reason" maxlength="300" placeholder="Describe por qué solicitas cancelar esta venta." ${sale && !sent ? '' : 'disabled'}>${state.reason}</textarea>
            <span class="field-error" role="alert" hidden></span>
          </div>
          <span class="field-hint" data-count aria-live="polite">${state.reason.trim().length}/300 · mínimo ${MIN_REASON} caracteres</span>
          <span class="field-hint">La venta no se cancela hasta recibir aprobación.</span>
          <button class="btn btn-primary ${sent ? 'is-sent' : ''}" type="submit" ${sale && !sent ? '' : 'disabled'}>${sent ? 'Solicitud enviada' : 'Enviar solicitud'}</button>
        </form>`
    );
  }

  function selectRow(row) {
    const sale = state.sales.find((s) => s.id === Number(row.dataset.sale));
    if (!sale) return;
    if (sale.status !== 'vigente') {
      toast(sale.status === 'pendiente' ? 'Esta venta ya tiene una solicitud pendiente de aprobación.' : 'Esta venta ya fue cancelada.', { type: 'error' });
      return;
    }
    if (state.selectedId !== sale.id) state.reason = '';
    state.selectedId = sale.id;
    state.sentFor = null;
    drawList();
    drawDetail();
  }

  const offs = [
    cleanup,
    on(outlet, 'click', '[data-sale]', (e, row) => {
      if (e.target.closest('[data-ticket]')) return;
      selectRow(row);
    }),
    // Reimprimir o descargar el ticket de una venta anterior (heurística 3).
    on(outlet, 'click', '[data-ticket]', (_, btn) => {
      const sale = state.sales.find((s) => s.id === Number(btn.dataset.ticket));
      if (sale) openTicket(sale, { allowNewSale: false });
    }),
    on(outlet, 'keydown', '[data-sale]', (e, row) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectRow(row);
      }
    }),
    on(outlet, 'input', '#search', (_, input) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        state.search = input.value.trim();
        load();
      }, 250);
    }),
    on(outlet, 'input', '#reason', (_, el) => {
      state.reason = el.value;
      const count = $('[data-count]', outlet);
      if (count) count.textContent = `${el.value.trim().length}/300 · mínimo ${MIN_REASON} caracteres`;
      if (el.value.trim().length >= MIN_REASON) clearFieldErrors(el.form);
    }),
    on(outlet, 'submit', '.request-form', async (e, form) => {
      e.preventDefault();
      const sale = selected();
      if (!sale) return;
      const reason = $('#reason', form).value.trim();
      if (!reason) return showFieldErrors(form, { reason: 'El motivo de la cancelación es obligatorio.' });
      if (reason.length < MIN_REASON) return showFieldErrors(form, { reason: `Explica el motivo con al menos ${MIN_REASON} caracteres.` });
      const btn = $('button[type=submit]', form);
      setLoading(btn, true, 'Enviando…');
      try {
        await api.requestCancellation({ saleId: sale.id, reason });
        sale.status = 'pendiente';
        state.sentFor = sale.id;
        drawList();
        drawDetail();
        toast('Solicitud enviada, pendiente de aprobación');
      } catch (err) {
        setLoading(btn, false);
        if (err.fields?.reason) showFieldErrors(form, err.fields);
        else toast(err.message, { type: 'error' });
      }
    }),
    on(outlet, 'click', '[data-action=retry]', load),
  ];

  load();
  return () => {
    clearTimeout(searchTimer);
    offs.forEach((off) => off());
  };
}
