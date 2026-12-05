// Enrutador basado en History API con rutas parametrizadas y protección por rol.
import { session } from './session.js';

const routes = [];
let outlet = null;
let cleanup = null;
let navToken = 0;

export function defineRoute(pattern, { roles, load }) {
  const keys = [];
  const regex = new RegExp(
    '^' + pattern.replace(/\/:([a-zA-Z]+)/g, (_, k) => (keys.push(k), '/([^/]+)')) + '/?$'
  );
  routes.push({ pattern, regex, keys, roles, load });
}

export function navigate(path, { replace = false } = {}) {
  if (path === location.pathname + location.search && !replace) return resolve();
  history[replace ? 'replaceState' : 'pushState']({}, '', path);
  return resolve();
}

export function currentPath() {
  return location.pathname;
}

async function resolve() {
  const token = ++navToken;
  const path = location.pathname;
  const match = routes
    .map((r) => ({ r, m: r.regex.exec(path) }))
    .find((x) => x.m);

  if (!match) return navigate(session.homePath(), { replace: true });
  const { r, m } = match;
  const user = session.user;

  if (r.roles && !user) return navigate('/login', { replace: true });
  if (r.roles && !r.roles.includes(user.role)) return navigate(session.homePath(), { replace: true });
  if (!r.roles && user && r.pattern === '/login') {
    // Un usuario con sesión no necesita volver al login.
    return navigate(session.homePath(), { replace: true });
  }

  const params = {};
  r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));

  if (typeof cleanup === 'function') cleanup();
  cleanup = null;
  const page = await r.load();
  if (token !== navToken) return undefined; // otra navegación ganó
  window.scrollTo(0, 0);
  cleanup = await page.default(outlet, { params, query: new URLSearchParams(location.search) });
  announcePage();
  return undefined;
}

// Actualiza el título de la pestaña y lleva el foco al encabezado de la nueva pantalla,
// para que los lectores de pantalla anuncien el cambio (WCAG 2.4.2 y 2.4.3).
let firstPage = true;
let titleObserver = null;
function announcePage() {
  titleObserver?.disconnect();
  const h1 = outlet.querySelector('h1');
  if (!h1) {
    // Pantallas que pintan su encabezado después de cargar datos.
    titleObserver = new MutationObserver(() => {
      if (outlet.querySelector('h1')) {
        titleObserver.disconnect();
        announcePage();
      }
    });
    titleObserver.observe(outlet, { childList: true, subtree: true });
    return;
  }
  const name = h1?.textContent.trim();
  document.title = name ? `${name} · Autolavado` : 'Autolavado · Punto de venta';
  if (firstPage) {
    firstPage = false;
    return; // en la carga inicial cada pantalla decide su foco (p. ej. el usuario en el login)
  }
  if (h1 && !outlet.contains(document.activeElement)) {
    h1.setAttribute('tabindex', '-1');
    h1.focus({ preventScroll: true });
  }
}

export function startRouter(target) {
  outlet = target;
  window.addEventListener('popstate', resolve);
  // Intercepta los enlaces internos marcados con data-link.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[data-link]');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    navigate(link.getAttribute('href'));
  });
  return resolve();
}
