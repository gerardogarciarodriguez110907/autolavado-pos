// Layouts compartidos: encabezado de empleado y barra lateral de administrador.
import { html, raw, render, $, on } from '../core/dom.js';
import { api } from '../core/api.js';
import { session } from '../core/session.js';
import { navigate } from '../core/router.js';
import { Brand, toast } from '../ui/components.js';
import { icons } from '../ui/icons.js';

async function logout() {
  try {
    await api.logout();
  } catch {
    // Aunque falle la red, se limpia la sesión local.
  }
  session.clear();
  navigate('/login', { replace: true });
}

// WCAG 2.4.1: enlace para saltar el encabezado y el menú. Se maneja aquí para no alterar la URL (el router usa popstate).
function skipToMain(event) {
  event.preventDefault();
  const main = document.getElementById('contenido');
  main?.focus();
  main?.scrollIntoView({ block: 'start' });
}

export function employeeLayout(root, { variant = 'sale' } = {}) {
  const user = session.user;
  const shift = user.shift ? ` · Turno ${user.shift.toLowerCase()}` : '';
  render(
    root,
    html`<a class="skip-link" href="#contenido">Saltar al contenido principal</a>
    <header class="emp-header">
      ${Brand({ href: '/venta' })}
      <nav aria-label="Principal">${variant === 'sale' ? html`<a href="/venta" data-link>Venta de paquetes</a>` : ''}</nav>
      ${variant === 'sale'
        ? html`<div class="user-box"><strong>${user.fullName}</strong><span>Empleado${shift}</span></div>`
        : html`<div class="user-inline">${user.fullName} · Empleado</div>`}
      <button class="btn btn-secondary" type="button" data-action="logout">Cerrar sesión</button>
    </header>
    <main class="emp-main" id="contenido" tabindex="-1" data-outlet></main>`
  );
  const offLogout = on(root, 'click', '[data-action=logout]', logout);
  const offSkip = on(root, 'click', '.skip-link', skipToMain);
  return { outlet: $('[data-outlet]', root), cleanup: () => { offLogout(); offSkip(); } };
}

const NAV = [
  { path: '/admin/corte', label: 'Corte del día', icon: icons.dashboard },
  { path: '/admin/reportes', label: 'Reportes', icon: icons.calendar },
  { path: '/admin/ventas-empleado', label: 'Ventas por empleado', icon: icons.receipt },
  { path: '/admin/solicitudes', label: 'Solicitudes de cancelación', icon: icons.cancel, badge: true },
  { path: '/admin/paquetes', label: 'Paquetes', icon: icons.box },
  { path: '/admin/promocion', label: 'Promoción', icon: icons.promo },
  { path: '/admin/empleados', label: 'Empleados', icon: icons.users },
];

export function adminLayout(root, active) {
  const user = session.user;
  render(
    root,
    html`<a class="skip-link" href="#contenido">Saltar al contenido principal</a>
    <div class="admin">
      <aside class="sidebar" id="admin-sidebar" aria-label="Menú de administración">
        ${Brand({ href: '/admin/corte' })}
        <div class="overline">Administración</div>
        <nav>
          ${NAV.map(
            (item) => html`<a class="nav-item ${item.path === active ? 'is-active' : ''}" href="${item.path}" data-link ${item.path === active ? raw('aria-current="page"') : ''}>
              ${item.icon()}<span>${item.label}</span>${item.badge ? html`<span class="badge" data-pending-badge hidden></span>` : ''}
            </a>`
          )}
        </nav>
        <div class="sidebar-foot">
          <p>Operación interna<br />Un servicio, todo bajo control.</p>
          <button class="btn btn-link" type="button" data-action="logout">Cerrar sesión</button>
        </div>
      </aside>
      <div class="admin-body">
        <header class="admin-top">
          <button class="btn btn-secondary btn-sm menu-toggle" type="button" data-action="menu" aria-label="Abrir menú" aria-expanded="false" aria-controls="admin-sidebar">${icons.menu()}</button>
          <span class="system">Sistema de Punto de Venta para Autolavado</span>
          <div class="who"><strong>${user.fullName}</strong><span>Administrador</span></div>
        </header>
        <main class="admin-main" id="contenido" tabindex="-1" data-outlet></main>
      </div>
    </div>`
  );
  const shell = $('.admin', root);
  // En pantallas chicas el menú oculto no debe recibir el foco (WCAG 2.1.1 / 2.4.3).
  const narrow = window.matchMedia('(max-width: 960px)');
  const sidebar = $('.sidebar', root);
  const menuBtn = $('[data-action=menu]', root);
  const syncInert = () => {
    const open = shell.classList.contains('menu-open');
    sidebar.inert = narrow.matches && !open;
    menuBtn?.setAttribute('aria-expanded', String(open));
  };
  narrow.addEventListener('change', syncInert);
  const menuObserver = new MutationObserver(syncInert);
  menuObserver.observe(shell, { attributes: true, attributeFilter: ['class'] });
  syncInert();
  const offs = [
    on(root, 'click', '[data-action=logout]', logout),
    on(root, 'click', '.skip-link', skipToMain),
    on(root, 'click', '[data-action=menu]', (_, btn) => btn.setAttribute('aria-expanded', String(shell.classList.toggle('menu-open')))),
    on(root, 'click', '.nav-item', () => shell.classList.remove('menu-open')),
  ];
  shell.addEventListener('click', (e) => {
    if (shell.classList.contains('menu-open') && !e.target.closest('.sidebar') && !e.target.closest('[data-action=menu]')) {
      shell.classList.remove('menu-open');
    }
  });
  refreshPendingBadge(root);
  return { outlet: $('[data-outlet]', root), cleanup: () => {
      offs.forEach((f) => f());
      menuObserver.disconnect();
      narrow.removeEventListener('change', syncInert);
    },
  };
}

// Muestra el número de solicitudes pendientes en el menú lateral.
export async function refreshPendingBadge(root = document) {
  const badge = $('[data-pending-badge]', root);
  if (!badge) return;
  try {
    const { pending } = await api.cancellations('pendiente');
    badge.textContent = pending;
    badge.hidden = pending === 0;
  } catch {
    badge.hidden = true;
  }
}

export { toast };
