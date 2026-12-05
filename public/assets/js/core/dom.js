// Utilidades de DOM: plantillas seguras (escapan HTML) y delegación de eventos.

const RAW = Symbol('raw');

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Marca un fragmento como HTML de confianza (no se escapa).
export function raw(html) {
  return { [RAW]: true, html: String(html) };
}

function stringify(value) {
  if (value === null || value === undefined || value === false) return '';
  if (Array.isArray(value)) return value.map(stringify).join('');
  if (typeof value === 'object' && value[RAW]) return value.html;
  return escapeHtml(value);
}

// Plantilla etiquetada: html`<p>${texto}</p>` escapa automáticamente los valores.
export function html(strings, ...values) {
  let out = '';
  strings.forEach((s, i) => {
    out += s;
    if (i < values.length) out += stringify(values[i]);
  });
  return raw(out);
}

export function render(target, template) {
  target.innerHTML = template?.html ?? String(template ?? '');
  return target;
}

export function toElement(template) {
  const tpl = document.createElement('template');
  tpl.innerHTML = template.html.trim();
  return tpl.content.firstElementChild;
}

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

// Delegación: on(root, 'click', '[data-action=save]', (event, el) => ...)
export function on(root, type, selector, handler) {
  const listener = (event) => {
    const el = event.target.closest(selector);
    if (el && root.contains(el)) handler(event, el);
  };
  root.addEventListener(type, listener);
  return () => root.removeEventListener(type, listener);
}

export function classes(map) {
  return Object.entries(map)
    .filter(([, v]) => v)
    .map(([k]) => k)
    .join(' ');
}
