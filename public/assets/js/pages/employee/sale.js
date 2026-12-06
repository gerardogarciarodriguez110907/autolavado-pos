// Pantallas 05–10 y 27: Venta de paquetes con tarjeta de promoción.
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { formatLongDate, formatMoney, formatTime, plural } from '../../core/format.js';
import { employeeLayout } from '../../layouts/layouts.js';
import { ErrorState, Loading, clearFieldErrors, setLoading, showFieldErrors, toast } from '../../ui/components.js';
import { icons } from '../../ui/icons.js';
import { openTicket } from './ticket.js';

const ORDINALS = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava', 'Novena', 'Décima'];
const ordinal = (n) => (ORDINALS[n - 1] ? `${ORDINALS[n - 1]} visita` : `Visita ${n}`);

// Misma regla que el servidor: acepta "al0001", "AL 0001", "AL-1" o solo "0001".
export function normalizeCode(value) {
  const raw = String(value ?? '').trim().toUpperCase().replace(/[\s_.]/g, '');
  const m = /^(?:AL-?)?(\d{1,4})$/.exec(raw);
  return m ? `AL-${m[1].padStart(4, '0')}` : raw;
}
const isCompleteCode = (value) => /^(?:AL-?)?\d{4}$/.test(String(value).trim().toUpperCase().replace(/[\s_.]/g, ''));
const isTyping = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
// WCAG 2.1.4: los atajos de una sola tecla se pueden desactivar (se recuerda en este equipo).
const SHORTCUTS_KEY = 'autolavado.atajos';
const shortcutsOn = () => localStorage.getItem(SHORTCUTS_KEY) !== 'off';

export default function SalePage(root) {
  const { outlet, cleanup } = employeeLayout(root, { variant: 'sale' });
  const state = {
    packages: [],
    selectedId: null,
    hasCard: false,
    cardCode: '',
    card: null, // resultado de la consulta
    freePackageId: null,
    lookingUp: false,
    submitting: false,
    replacedName: null, // paquete sustituido por el del lavado gratuito
    myRequests: { pending: 0, cancelled: 0 },
  };
  let lookupTimer = null;
  const announce = (text) => {
    const live = $('[data-live]', outlet);
    if (live) live.textContent = text;
  };

  const selected = () => state.packages.find((p) => p.id === state.selectedId) || null;
  const isFree = () => state.hasCard && state.card?.state === 'gratis';

  async function load() {
    render(outlet, Loading('Cargando paquetes…'));
    try {
      const { packages } = await api.packages();
      state.packages = packages;
      draw();
      loadMyRequests();
    } catch (err) {
      render(outlet, ErrorState(err.message));
    }
  }

  function draw() {
    render(
      outlet,
      html`<h1 class="page-title">Nueva venta</h1>
        <p class="page-subtitle">Selecciona el paquete que necesita el cliente.</p>
        <div class="sale-layout">
          <section aria-label="Paquetes disponibles">
            <div class="package-grid" data-grid></div>
            <p class="prices-note">Todos los precios están expresados en pesos mexicanos (MXN).</p>
          </section>
          <aside>
            <div class="card summary" data-summary></div>
            <div class="summary-foot"><a class="btn btn-link danger" href="/venta/cancelacion" data-link>Solicitar cancelación de venta</a></div>
            <p class="my-requests" data-my-requests></p>
          </aside>
        </div>
        <p class="kbd-hint">Atajos: <kbd>1</kbd>–<kbd>${Math.min(state.packages.length, 9)}</kbd> elegir paquete · <kbd>Ctrl</kbd> + <kbd>Enter</kbd> confirmar venta
          <label class="kbd-toggle"><input type="checkbox" data-shortcuts ${shortcutsOn() ? 'checked' : ''} /> Atajos de una tecla (1–9) activos</label></p>
        <div class="sr-only" aria-live="polite" data-live></div>`
    );
    drawPackages();
    drawSummary();
  }

  function drawPackages() {
    const grid = $('[data-grid]', outlet);
    if (!state.packages.length) {
      render(grid, html`<div class="card" style="grid-column:1/-1"><div class="state"><div class="state-title">No hay paquetes disponibles</div><div>Pide al administrador que registre al menos un paquete.</div></div></div>`);
      return;
    }
    render(
      grid,
      html`${state.packages.map((p, i) => {
        const disabled = isFree() && p.id !== state.freePackageId;
        const isSel = p.id === state.selectedId;
        return html`<article class="package-card ${isSel ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''}" aria-disabled="${String(Boolean(disabled))}">
          <img src="${p.imageUrl}" alt="${p.name}" loading="lazy" />
          <div class="body">
            <h3>${p.cardTitle}</h3>
            <p>${p.description}</p>
            <div class="foot">
              <span class="price">${formatMoney(p.price)}</span>
              <button class="btn btn-secondary" type="button" data-choose="${p.id}" ${disabled ? 'disabled' : ''} aria-pressed="${String(Boolean(isSel))}" aria-label="${isSel ? 'Elegido' : 'Elegir'}: ${p.name}, ${formatMoney(p.price)}" aria-keyshortcuts="${i < 9 ? i + 1 : ''}" title="${i < 9 ? `Atajo: tecla ${i + 1}` : ''}">${isSel ? 'Elegido' : 'Elegir'}</button>
            </div>
          </div>
        </article>`;
      })}`
    );
  }

  // Resumen de la tarjeta: visitas acumuladas, cuántas faltan y el plazo para conseguirlas.
  function cardFacts(c) {
    const fresh = c.state === 'nueva' || c.state === 'vencida' || c.state === 'reinicio';
    const until = c.deadline ? `${formatLongDate(c.deadline)} a las ${formatTime(c.deadline)}` : '';
    const missing =
      c.state === 'gratis'
        ? 'Ninguna: esta visita es el lavado gratis'
        : `${plural(c.visitsToFree, 'visita pagada', 'visitas pagadas')} (contando esta venta) y la siguiente es gratis`;
    return html`<dl class="card-facts">
      <div><dt>Visitas en este periodo</dt><dd><b>${c.visits} de ${c.visitsRequired}</b>${fresh ? ' · esta venta será la primera' : ''}</dd></div>
      <div><dt>Le faltan</dt><dd>${missing}</dd></div>
      <div><dt>Plazo</dt><dd><b>${plural(c.daysLeft, 'día', 'días')}</b>${fresh ? ' a partir de hoy' : ' restantes'} · hasta el ${until}</dd></div>
      <div><dt>Visitas totales con la tarjeta</dt><dd>${c.totalVisits}</dd></div>
    </dl>`;
  }

  function cardNotice() {
    const notice = cardNoticeBody();
    return state.hasCard && state.card ? html`${notice}${cardFacts(state.card)}` : notice;
  }

  function cardNoticeBody() {
    const c = state.card;
    if (!state.hasCard) {
      return selected()
        ? html`<div class="notice info"><strong>La tarjeta es opcional.</strong>El cobro se realiza en efectivo, fuera del sistema.</div>`
        : html`<div class="notice info"><strong>Elige un paquete para continuar.</strong>El cobro se realiza en efectivo, fuera del sistema.</div>`;
    }
    if (!c) {
      return html`<div class="notice info"><strong>${selected() ? 'Consulta la tarjeta del cliente.' : 'Elige un paquete para continuar.'}</strong>Teclea el número de la tarjeta (por ejemplo 0024); se consulta sola al completar los 4 dígitos. El cobro se realiza en efectivo, fuera del sistema.</div>`;
    }
    const total = c.visitsRequired;
    if (c.state === 'vigente') {
      const boxes = Array.from({ length: total }, (_, i) =>
        i < c.visits ? html`<span class="visit done">${icons.check(12)}</span>` : html`<span class="visit">${i + 1}</span>`
      );
      return html`<div class="notice info"><strong class="big">${c.visits} de ${total} visitas</strong>
        <div class="visits">${boxes}</div>
        Periodo de ${c.periodDays} días.</div>`;
    }
    if (c.state === 'nueva' && state.issuedCode === c.code) {
      return html`<div class="notice info issued"><strong class="big">Tarjeta entregada: ${c.code}</strong>
        Escribe <b>${c.code}</b> en la tarjeta física y entrégala al cliente.<br />Al confirmar esta venta se registra su primera visita.</div>`;
    }
    if (c.state === 'nueva') {
      return html`<div class="notice info"><strong class="big">Tarjeta nueva registrada</strong>
        0 de ${total} visitas · Periodo de ${c.periodDays} días.<br />Al confirmar esta venta se registra la primera visita.</div>`;
    }
    if (c.state === 'gratis') {
      const free = state.packages.find((p) => p.id === state.freePackageId);
      return html`<div class="notice free"><strong>¡Lavado gratuito!</strong>
        ${ordinal(total)} · Se aplica el paquete más económico (${free ? free.name : 'paquete más económico'}) con importe de $0.
        ${state.replacedName
          ? html`<span class="changed">Se cambió “${state.replacedName}” por el paquete del beneficio. Si el cliente prefiere otro paquete, elige “No” en la tarjeta para cobrarlo normal: su beneficio se conserva para la siguiente visita.</span>`
          : ''}</div>`;
    }
    if (c.state === 'vencida') {
      return html`<div class="notice expired"><strong>El periodo venció, el conteo se reinició</strong>
        0 de ${total} visitas · Nuevo periodo de ${c.periodDays} días.<br />Esta venta contará como la primera visita.</div>`;
    }
    return html`<div class="notice info"><strong>Ciclo completado, inicia uno nuevo</strong>
      0 de ${total} visitas · Nuevo periodo de ${c.periodDays} días.<br />Esta venta contará como la primera visita.</div>`;
  }

  function drawSummary() {
    const box = $('[data-summary]', outlet);
    const pkg = selected();
    const price = pkg ? (isFree() ? 0 : pkg.price) : null;
    render(
      box,
      html`<h2>Resumen de venta</h2>
        <div class="block">
          <div class="overline">Paquete</div>
          ${pkg
            ? html`<div class="pkg-name">${pkg.name}</div><div class="pkg-price">${formatMoney(price)}</div>`
            : html`<div class="pkg-empty">Aún no seleccionas un paquete</div><div class="pkg-dash"></div>`}
        </div>
        <div class="block">
          <div class="question" id="card-q">¿El cliente tiene tarjeta de promoción?</div>
          <div class="toggle-pair" role="group" aria-labelledby="card-q">
            <button type="button" data-has-card="yes" aria-pressed="${String(Boolean(state.hasCard))}">Sí</button>
            <button type="button" data-has-card="no" aria-pressed="${String(!state.hasCard)}">No</button>
          </div>
          <button class="btn btn-secondary btn-sm give-card" type="button" data-issue-card>${icons.check(14)} Dar tarjeta nueva</button>
          ${state.hasCard
            ? html`<form class="card-lookup" data-lookup novalidate>
                <div class="field" data-field="cardCode">
                  <label class="field-label" for="f-cardCode">Código de la tarjeta</label>
                  <div class="row">
                    <input class="input" id="f-cardCode" name="cardCode" value="${state.cardCode}" placeholder="AL-0000 o solo 0000" autocomplete="off" maxlength="7" spellcheck="false" />
                    <button class="btn btn-secondary" type="submit" data-lookup-btn>Consultar tarjeta</button>
                  </div>
                  <span class="field-error" role="alert" hidden></span>
                </div>
              </form>`
            : html`<p class="no-card-note">La venta se registrará sin acumular visitas.</p>`}
          ${cardNotice()}
          <details class="help" ${state.helpOpen ? 'open' : ''}><summary>¿Cómo funciona la tarjeta?</summary><div class="help-body"><ol>
            <li>Cada venta con tarjeta suma una visita dentro del periodo.</li>
            <li>La visita que completa el ciclo es gratis y aplica al paquete más económico.</li>
            <li>Si el periodo vence, el conteo vuelve a empezar.</li>
            <li>Si se cancela un lavado gratuito, el cliente conserva su beneficio.</li>
          </ol></div></details>
          <button class="btn btn-primary btn-block confirm" type="button" data-confirm ${pkg ? '' : 'disabled'}>Confirmar venta</button>
        </div>`
    );
  }

  async function lookupCard() {
    const form = $('[data-lookup]', outlet);
    const input = $('[name=cardCode]', form);
    const code = normalizeCode(input.value);
    input.value = code;
    state.cardCode = code;
    const showErr = (msg) => {
      showFieldErrors(form, { cardCode: msg });
      input.focus();
    };
    if (!code) return showErr('Teclea el código de la tarjeta.');
    if (!/^AL-\d{4}$/.test(code)) return showErr('Escribe el número de la tarjeta: AL-0000 o solo los 4 dígitos.');
    const btn = $('[data-lookup-btn]', form);
    setLoading(btn, true, 'Consultando');
    try {
      const { card, freePackageId } = await api.card(code);
      state.card = card;
      state.freePackageId = freePackageId;
      state.replacedName = null;
      if (card.state === 'gratis' && freePackageId) {
        const prev = selected();
        if (prev && prev.id !== freePackageId) state.replacedName = prev.name;
        state.selectedId = freePackageId;
      }
      drawPackages();
      drawSummary();
      announce(
        card.state === 'gratis'
          ? 'Lavado gratuito: se aplicó el paquete más económico con importe de cero pesos.'
          : `Tarjeta ${card.code}: ${card.visits} de ${card.visitsRequired} visitas.`
      );
      return card;
    } catch (err) {
      setLoading(btn, false);
      showErr(err.fields?.cardCode || err.message);
      return null;
    }
  }

  async function confirmSale() {
    const pkg = selected();
    if (!pkg || state.submitting) return;
    if (state.hasCard && (!state.card || state.card.code !== state.cardCode)) {
      const card = await lookupCard();
      if (card) toast('Revisa el estado de la tarjeta y confirma la venta.');
      return;
    }
    const btn = $('[data-confirm]', outlet);
    state.submitting = true;
    setLoading(btn, true, 'Registrando venta…');
    try {
      const { sale } = await api.createSale({ packageId: pkg.id, hasCard: state.hasCard, cardCode: state.hasCard ? state.cardCode : undefined });
      openTicket(sale, { onNewSale: reset });
    } catch (err) {
      toast(err.message, { type: 'error', timeout: 6000 });
      setLoading(btn, false);
      // Si cambió el estado de la tarjeta (p. ej. otra caja la usó), se vuelve a consultar.
      if (state.hasCard) {
        state.card = null;
        drawSummary();
      }
    } finally {
      state.submitting = false;
    }
  }

  function reset() {
    Object.assign(state, { selectedId: null, hasCard: false, cardCode: '', card: null, freePackageId: null, replacedName: null, issuedCode: null });
    // WCAG 2.4.3: al cerrar el ticket el foco vuelve al inicio de la venta, no se pierde en <body>.
    load().then(() => {
      const h1 = $('h1', outlet);
      if (!h1 || outlet.contains(document.activeElement)) return;
      h1.setAttribute('tabindex', '-1');
      h1.focus();
    });
  }

  // Elige un paquete y devuelve el foco al mismo botón para no perder el lugar (WCAG 2.4.3).
  function choose(id, { keepFocus = true } = {}) {
    if (isFree() && id !== state.freePackageId) return;
    state.selectedId = id;
    state.replacedName = null;
    drawPackages();
    drawSummary();
    const pkg = selected();
    if (pkg) announce(`Paquete elegido: ${pkg.name}, ${formatMoney(isFree() ? 0 : pkg.price)}.`);
    if (keepFocus) $(`[data-choose="${id}"]`, outlet)?.focus();
  }

  // Muestra al empleado sus solicitudes de cancelación pendientes (heurística 1).
  async function loadMyRequests() {
    try {
      const { sales } = await api.mySales('');
      const pending = sales.filter((s) => s.status === 'pendiente').length;
      const box = $('[data-my-requests]', outlet);
      if (!box) return;
      box.innerHTML = pending
        ? `Tienes <strong>${pending} ${pending === 1 ? 'solicitud pendiente' : 'solicitudes pendientes'}</strong> de aprobación.`
        : '';
    } catch {
      // No es crítico para vender.
    }
  }

  function onShortcut(e) {
    if (document.querySelector('.modal-backdrop')) return;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      confirmSale();
      return;
    }
    if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key) && shortcutsOn()) {
      const pkg = state.packages[Number(e.key) - 1];
      if (pkg) {
        e.preventDefault();
        choose(pkg.id);
      }
    }
  }
  document.addEventListener('keydown', onShortcut);

  const offs = [
    cleanup,
    on(outlet, 'click', '[data-choose]', (_, btn) => choose(Number(btn.dataset.choose))),
    on(outlet, 'change', '[data-shortcuts]', (_, box) => {
      localStorage.setItem(SHORTCUTS_KEY, box.checked ? 'on' : 'off');
      announce(box.checked ? 'Atajos de una tecla activados.' : 'Atajos de una tecla desactivados.');
    }),
    on(outlet, 'click', '.help summary', (_, el) => setTimeout(() => (state.helpOpen = el.parentElement.open))),
    on(outlet, 'click', '[data-has-card]', (_, btn) => {
      const hasCard = btn.dataset.hasCard === 'yes';
      if (hasCard === state.hasCard) return;
      state.hasCard = hasCard;
      if (!hasCard) {
        if (state.card?.state === 'gratis') state.selectedId = null;
        state.card = null;
        state.freePackageId = null;
      }
      drawPackages();
      drawSummary();
      if (hasCard) $('[name=cardCode]', outlet)?.focus();
    }),
    // Entrega una tarjeta nueva: el sistema asigna el siguiente número libre y lo deja listo para la venta.
    on(outlet, 'click', '[data-issue-card]', async (_, btn) => {
      setLoading(btn, true, 'Asignando…');
      try {
        const { card } = await api.issueCard();
        Object.assign(state, { hasCard: true, card, cardCode: card.code, issuedCode: card.code, freePackageId: null, replacedName: null });
        drawPackages();
        drawSummary();
        announce(`Tarjeta nueva asignada: ${card.code}. Escríbela en la tarjeta física.`);
        toast(`Tarjeta ${card.code} asignada. Escribe ese número en la tarjeta del cliente.`);
        $('[data-confirm]', outlet)?.focus();
      } catch (err) {
        setLoading(btn, false);
        toast(err.message, { type: 'error' });
      }
    }),
    on(outlet, 'submit', '[data-lookup]', (e) => {
      e.preventDefault();
      lookupCard();
    }),
    on(outlet, 'input', '[name=cardCode]', (_, input) => {
      state.cardCode = normalizeCode(input.value);
      const field = input.closest('[data-field]');
      if (field?.classList.contains('has-error')) clearFieldErrors(input.closest('form'));
      // Si cambia el código, la consulta anterior deja de ser válida.
      if (state.card && state.card.code !== state.cardCode) {
        const wasFree = state.card.state === 'gratis';
        state.card = null;
        state.freePackageId = null;
        state.replacedName = null;
        if (wasFree) state.selectedId = null;
        const pos = input.selectionStart;
        drawPackages();
        drawSummary();
        const again = $('[name=cardCode]', outlet);
        again.focus();
        again.setSelectionRange(pos, pos);
      }
      // Consulta automática al completar los 4 dígitos (heurística 7).
      clearTimeout(lookupTimer);
      if (isCompleteCode(input.value) && state.card?.code !== state.cardCode) {
        lookupTimer = setTimeout(lookupCard, 350);
      }
    }),
    on(outlet, 'click', '[data-confirm]', confirmSale),
    on(outlet, 'click', '[data-action=retry]', load),
  ];

  load();
  return () => {
    clearTimeout(lookupTimer);
    document.removeEventListener('keydown', onShortcut);
    offs.forEach((off) => off());
  };
}

