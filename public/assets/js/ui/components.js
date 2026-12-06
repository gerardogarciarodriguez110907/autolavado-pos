// Componentes reutilizables de la interfaz.
import { html, raw, toElement, $, $$, classes } from '../core/dom.js';
import { icons, logo } from './icons.js';

export function Brand({ href = null } = {}) {
  const inner = html`${logo()}<span><span class="brand-name">AUTOLAVADO</span><span class="brand-sub">Punto de venta</span></span>`;
  return href ? html`<a class="brand" href="${href}" data-link>${inner}</a>` : html`<span class="brand">${inner}</span>`;
}

export function StatusPill(status) {
  const labels = { vigente: 'Vigente', pendiente: 'Pendiente', cancelada: 'Cancelada', aprobada: 'Aprobada', rechazada: 'Rechazada' };
  return html`<span class="pill pill-${status}">${labels[status] || status}</span>`;
}

export function Field({ name, label, type = 'text', value = '', placeholder = '', required = false, hint = '', attrs = '', control = null }) {
  const id = `f-${name}`;
  const input =
    control ||
    (type === 'textarea'
      ? html`<textarea class="textarea" id="${id}" name="${name}" placeholder="${placeholder}" ${raw(attrs)}>${value}</textarea>`
      : html`<input class="input" id="${id}" name="${name}" type="${type}" value="${value}" placeholder="${placeholder}" ${raw(attrs)} />`);
  return html`<div class="field" data-field="${name}">
    <label class="field-label" for="${id}">${label}${required ? ' *' : ''}</label>
    ${input}
    <span class="field-error" role="alert" hidden></span>
    ${hint ? html`<span class="field-hint">${hint}</span>` : ''}
  </div>`;
}

export function SelectField({ name, label, value = '', options, required = false, placeholder = 'Selecciona una opción' }) {
  const control = html`<select class="select" id="f-${name}" name="${name}">
    <option value="" ${value ? '' : 'selected'} disabled>${placeholder}</option>
    ${options.map((o) => html`<option value="${o}" ${o === value ? 'selected' : ''}>${o}</option>`)}
  </select>`;
  return Field({ name, label, required, control });
}

// Muestra los errores de validación devueltos por la API en los campos del formulario.
export function showFieldErrors(form, fields = {}) {
  clearFieldErrors(form);
  let first = null;
  for (const [name, message] of Object.entries(fields)) {
    const field = $(`[data-field="${name}"]`, form);
    if (!field) continue;
    field.classList.add('has-error');
    const err = $('.field-error', field);
    err.textContent = message;
    err.hidden = false;
    markInvalid(field, true);
    first ||= $('input, textarea, select', field);
  }
  first?.focus();
}

// WCAG 1.3.1 / 3.3.1: el campo queda marcado como inválido y vinculado a su mensaje de error.
export function markInvalid(field, invalid) {
  const control = $('input, textarea, select', field);
  const err = $('.field-error', field);
  if (!control || !err) return;
  err.id ||= `err-${field.dataset.field || control.name}`;
  const ids = (control.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== err.id);
  if (invalid) {
    control.setAttribute('aria-invalid', 'true');
    ids.unshift(err.id);
  } else {
    control.removeAttribute('aria-invalid');
  }
  if (ids.length) control.setAttribute('aria-describedby', ids.join(' '));
  else control.removeAttribute('aria-describedby');
}

export function clearFieldErrors(form) {
  $$('.field.has-error', form).forEach((f) => {
    f.classList.remove('has-error');
    const err = $('.field-error', f);
    err.hidden = true;
    err.textContent = '';
    markInvalid(f, false);
  });
}

export function setFieldError(form, name, message) {
  showFieldErrors(form, { ...collectErrors(form), [name]: message });
}

function collectErrors(form) {
  const out = {};
  $$('.field.has-error', form).forEach((f) => (out[f.dataset.field] = $('.field-error', f).textContent));
  return out;
}

// Estado de carga en un botón.
export function setLoading(button, loading, label) {
  if (!button) return;
  if (loading) {
    button.dataset.label = button.innerHTML;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.innerHTML = `<span class="spinner" aria-hidden="true"></span>${label ?? ''}`;
  } else {
    button.disabled = false;
    button.removeAttribute('aria-busy');
    if (button.dataset.label) button.innerHTML = button.dataset.label;
  }
}

export const Loading = (label = 'Cargando…') =>
  html`<div class="state" role="status"><div class="spinner"></div><span>${label}</span></div>`;

export const EmptyState = (title, text = '') =>
  html`<div class="state"><div class="state-icon">${icons.inbox()}</div><div class="state-title">${title}</div>${text ? html`<div>${text}</div>` : ''}</div>`;

export const ErrorState = (message, retry = true) =>
  html`<div class="state state-error" role="alert"><div class="state-icon">${icons.alert()}</div><div class="state-title">No se pudo cargar la información</div><div>${message}</div>${retry ? html`<button class="btn btn-secondary btn-sm" data-action="retry" type="button">Reintentar</button>` : ''}</div>`;

// ----- Toasts -----
// Los errores permanecen más tiempo y todos los avisos se pueden cerrar (heurísticas 1 y 9).
export function toast(message, { type = 'success', timeout } = {}) {
  const region = document.getElementById('toasts');
  const isError = type === 'error';
  const el = toElement(
    html`<div class="${classes({ toast: true, 'toast-error': isError })}" role="${isError ? 'alert' : 'status'}">${isError ? icons.alert() : icons.check()}<span>${message}</span><button class="toast-close" type="button" aria-label="Cerrar aviso">×</button></div>`
  );
  region.appendChild(el);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    el.classList.add('is-leaving');
    const remove = () => el.remove();
    el.addEventListener('animationend', remove, { once: true });
    setTimeout(remove, 400);
  };
  el.querySelector('.toast-close').addEventListener('click', close);
  setTimeout(close, timeout ?? (isError ? 9000 : 5000));
}

// ----- Modales -----
export function openModal(content, { onClose, className = 'modal', labelledBy } = {}) {
  const backdrop = toElement(html`<div class="modal-backdrop" role="dialog" aria-modal="true" ${labelledBy ? raw(`aria-labelledby="${labelledBy}"`) : ''}></div>`);
  const box = document.createElement('div');
  box.className = className;
  box.innerHTML = content.html;
  backdrop.appendChild(box);
  document.body.appendChild(backdrop);
  const previouslyFocused = document.activeElement;
  const close = () => {
    document.removeEventListener('keydown', onKey);
    backdrop.remove();
    previouslyFocused?.focus?.();
    onClose?.();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    // Mantiene el foco dentro del diálogo mientras está abierto (WCAG 2.4.3).
    if (e.key === 'Tab') {
      const items = [...box.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (!box.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  document.addEventListener('keydown', onKey);
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop) close();
  });
  setTimeout(() => ($('[autofocus]', box) || $('button', box))?.focus(), 30);
  return { el: box, close };
}

// Confirmación antes de acciones destructivas. Devuelve una promesa con true/false.
// Si se pasa `action`, se ejecuta con el botón en estado de carga y el modal sólo se cierra si tiene éxito.
export function confirmDialog({ title, message, confirmLabel = 'Confirmar', cancelLabel = 'Volver', tone = 'danger', reference = '', action }) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (v) => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };
    const modal = openModal(
      html`<h2 class="modal-title" id="confirm-title">${title}</h2>
        <p class="modal-body">${message}</p>
        <div class="alert alert-danger" data-error hidden style="margin-top:14px"></div>
        <div class="modal-actions">
          <button class="btn btn-secondary" type="button" data-cancel>${cancelLabel}</button>
          <button class="btn ${tone === 'danger' ? 'btn-danger' : 'btn-primary'}" type="button" data-confirm>${confirmLabel}</button>
        </div>
        ${reference ? html`<p class="modal-ref">${reference}</p>` : ''}`,
      { labelledBy: 'confirm-title', onClose: () => finish(false) }
    );
    $('[data-cancel]', modal.el).addEventListener('click', () => modal.close());
    $('[data-confirm]', modal.el).addEventListener('click', async (e) => {
      if (!action) {
        finish(true);
        modal.close();
        return;
      }
      const btn = e.currentTarget;
      const errorBox = $('[data-error]', modal.el);
      errorBox.hidden = true;
      setLoading(btn, true);
      try {
        const result = await action();
        finish(result ?? true);
        modal.close();
      } catch (err) {
        setLoading(btn, false);
        errorBox.textContent = err.message;
        errorBox.hidden = false;
      }
    });
  });
}

// Convierte un archivo de imagen en data URL validando tipo y tamaño.
export function readImageFile(file, maxBytes = 3 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      reject(new Error('La fotografía debe ser una imagen JPG, PNG o WEBP.'));
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error('La fotografía debe pesar menos de 3 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });
}

export function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}
