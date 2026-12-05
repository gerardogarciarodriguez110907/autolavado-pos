// Pantalla 21: Gestión de la promoción (tarjeta de visitas).
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { adminLayout } from '../../layouts/layouts.js';
import { ErrorState, Field, Loading, clearFieldErrors, confirmDialog, setLoading, showFieldErrors, toast } from '../../ui/components.js';
import { navigate } from '../../core/router.js';
import { icons } from '../../ui/icons.js';

const ORDINAL_F = ['', 'primera', 'segunda', 'tercera', 'cuarta', 'quinta', 'sexta', 'séptima', 'octava', 'novena', 'décima'];
const ruleText = (v) =>
  `${ORDINAL_F[v] ? `La ${ORDINAL_F[v]} visita` : `La visita número ${v}`} aplica al paquete más económico con importe de $0.`;

function Preview(visits, days) {
  const v = Number(visits);
  const d = Number(days);
  const valid = Number.isInteger(v) && v >= 2 && v <= 20 && Number.isInteger(d) && d >= 1 && d <= 365;
  if (!valid) {
    return html`<div class="overline">Promoción actual</div><h3>Completa los datos<br />para ver la vista previa.</h3>`;
  }
  return html`<div class="overline">Promoción actual</div>
    <h3>${v} visitas.<br />Un lavado gratis.</h3>
    <div class="boxes">${Array.from({ length: v }, (_, i) =>
      i === v - 1 ? html`<span class="box star">${icons.star()}</span>` : html`<span class="box">${icons.check(18)}</span>`
    )}</div>
    <p class="lead">Completa el ciclo dentro de ${d} ${d === 1 ? 'día' : 'días'}.</p>
    <p class="fine">Al vencer el periodo, el conteo se reinicia. El beneficio corresponde al paquete más económico.</p>`;
}

export default function PromotionPage(root) {
  const { outlet, cleanup } = adminLayout(root, '/admin/promocion');
  let saved = null; // valores guardados actualmente
  let dirty = false;

  async function init() {
    render(outlet, Loading('Cargando promoción…'));
    try {
      const { promotion } = await api.promotion();
      saved = promotion;
      dirty = false;
      draw(promotion);
    } catch (err) {
      render(outlet, ErrorState(err.message));
    }
  }

  function draw(promo) {
    render(
      outlet,
      html`<h1 class="page-title">Promoción</h1>
        <p class="page-subtitle">Configura el beneficio de las tarjetas de visitas.</p>
        <div class="promo-layout">
          <form class="card promo-form" novalidate>
            <div class="head"><h2>Tarjeta de visitas</h2><span class="pill pill-vigente">Vigente</span></div>
            <p class="sub">Premia la constancia de tus clientes.</p>
            <div class="fields">
              ${Field({ name: 'visitsRequired', label: 'Número de visitas requeridas', required: true, type: 'number', value: promo.visitsRequired, attrs: 'min="2" max="20" step="1" inputmode="numeric"' })}
              ${Field({ name: 'periodDays', label: 'Periodo en días', required: true, type: 'number', value: promo.periodDays, attrs: 'min="1" max="365" step="1" inputmode="numeric"' })}
            </div>
            <div class="notice"><strong>Solo puede haber una promoción activa a la vez.</strong><span data-rule>${ruleText(promo.visitsRequired)}</span></div>
            <p class="field-hint">${promo.activeCards ? `${promo.activeCards} ${promo.activeCards === 1 ? 'tarjeta tiene' : 'tarjetas tienen'} un ciclo en curso. ` : ''}Última actualización: ${promo.updatedAt?.slice(0, 16) ?? '—'}.</p>
            <button class="btn btn-primary btn-block" type="submit">Guardar promoción</button>
          </form>
          <aside class="promo-preview" data-preview aria-live="polite">${Preview(promo.visitsRequired, promo.periodDays)}</aside>
        </div>`
    );
  }

  const offs = [
    cleanup,
    on(outlet, 'input', '.promo-form', (_, form) => {
      dirty = true;
      $('[data-preview]', outlet).innerHTML = Preview(form.visitsRequired.value, form.periodDays.value).html;
      const v = Number(form.visitsRequired.value);
      const rule = $('[data-rule]', form);
      if (Number.isInteger(v) && v >= 2 && v <= 20) rule.textContent = ruleText(v);
    }),
    on(outlet, 'submit', '.promo-form', async (e, form) => {
      e.preventDefault();
      clearFieldErrors(form);
      const payload = { visitsRequired: form.visitsRequired.value, periodDays: form.periodDays.value };
      const errors = {};
      const v = Number(payload.visitsRequired);
      const d = Number(payload.periodDays);
      if (payload.visitsRequired === '') errors.visitsRequired = 'Indica el número de visitas requeridas.';
      else if (!Number.isInteger(v) || v < 2 || v > 20) errors.visitsRequired = 'Las visitas requeridas deben estar entre 2 y 20.';
      if (payload.periodDays === '') errors.periodDays = 'Indica el periodo en días.';
      else if (!Number.isInteger(d) || d < 1 || d > 365) errors.periodDays = 'El periodo debe estar entre 1 y 365 días.';
      if (Object.keys(errors).length) return showFieldErrors(form, errors);
      const changed = saved && (v !== saved.visitsRequired || d !== saved.periodDays);
      if (changed && saved.activeCards > 0) {
        // El cambio afecta de inmediato a las tarjetas en curso: se pide confirmación (heurística 5).
        const ok = await confirmDialog({
          title: '¿Aplicar la nueva promoción?',
          message: `${saved.activeCards} ${saved.activeCards === 1 ? 'tarjeta tiene' : 'tarjetas tienen'} un ciclo en curso. Con ${v} visitas y ${d} días, su avance y su fecha de vencimiento se recalculan desde ahora.`,
          confirmLabel: 'Aplicar cambios',
          cancelLabel: 'Revisar',
          tone: 'primary',
          reference: `Antes: ${saved.visitsRequired} visitas · ${saved.periodDays} días`,
        });
        if (!ok) return;
      }
      const btn = $('button[type=submit]', form);
      setLoading(btn, true, 'Guardando…');
      try {
        const { promotion } = await api.updatePromotion({ visitsRequired: v, periodDays: d });
        saved = { ...saved, ...promotion };
        dirty = false;
        toast('Cambios guardados correctamente');
      } catch (err) {
        if (err.fields) showFieldErrors(form, err.fields);
        else toast(err.message, { type: 'error' });
      } finally {
        setLoading(btn, false);
      }
    }),
    on(outlet, 'click', '[data-action=retry]', init),
    // Aviso de cambios sin guardar al salir por el menú (heurística 4: igual que en Paquetes).
    on(root, 'click', 'a[data-link]', async (e, link) => {
      if (!dirty) return;
      e.preventDefault();
      e.stopPropagation();
      const discard = await confirmDialog({
        title: '¿Descartar cambios?',
        message: 'Tienes cambios sin guardar en la promoción. Si sales ahora se perderán.',
        confirmLabel: 'Descartar cambios',
        cancelLabel: 'Seguir editando',
      });
      if (discard) {
        dirty = false;
        navigate(link.getAttribute('href'));
      }
    }),
  ];
  init();
  return () => offs.forEach((f) => f());
}

