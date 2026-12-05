// Pantallas 01–04: Iniciar sesión (empleado / administrador) y sus errores.
import { html, render, $, on } from '../core/dom.js';
import { api } from '../core/api.js';
import { session } from '../core/session.js';
import { navigate } from '../core/router.js';
import { Brand, Field, clearFieldErrors, showFieldErrors, setLoading } from '../ui/components.js';

export default function LoginPage(root) {
  let role = 'employee';

  render(
    root,
    html`<div class="login">
      <section class="login-hero">
        <div class="brand-box">${Brand()}</div>
        <h1>Sistema de Punto de Venta para Autolavado</h1>
        <p class="lead">Todo listo para un servicio impecable.</p>
        <img class="hero-img" src="/assets/img/paquete-6.jpg" alt="Empleado limpiando un auto azul dentro del autolavado" />
        <div class="hero-foot">
          <div class="accent"></div>
          <strong>Control simple. Atención excepcional.</strong>
          <p>Acceso exclusivo para personal del autolavado.</p>
        </div>
      </section>
      <section class="login-panel">
        <form class="login-form" novalidate>
          <div class="eyebrow">Bienvenido de nuevo</div>
          <h2>Inicia sesión</h2>
          <p class="intro">Ingresa tus credenciales para continuar.</p>
          <div class="segmented" role="tablist" aria-label="Tipo de acceso">
            <button type="button" role="tab" data-role="employee" aria-selected="true">Empleado</button>
            <button type="button" role="tab" data-role="admin" aria-selected="false">Administrador</button>
          </div>
          <div class="fields">
            ${Field({ name: 'username', label: 'Usuario', placeholder: 'ana.garcia', attrs: 'autocomplete="username" autocapitalize="none" spellcheck="false"' })}
            ${Field({ name: 'password', label: 'Contraseña', type: 'password', placeholder: '••••••••••', attrs: 'autocomplete="current-password"' })}
          </div>
          <div class="alert alert-danger" role="alert" data-error hidden></div>
          <button class="btn btn-primary" type="submit">Ingresar</button>
          <p class="foot">Sistema interno · Acceso autorizado</p>
        </form>
      </section>
    </div>`
  );

  const form = $('form', root);
  const errorBox = $('[data-error]', root);
  const username = $('[name=username]', form);
  username.focus();

  const offTabs = on(root, 'click', '[data-role]', (_, btn) => {
    role = btn.dataset.role;
    root.querySelectorAll('[data-role]').forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
    username.placeholder = role === 'admin' ? 'admin' : 'ana.garcia';
    errorBox.hidden = true;
    clearFieldErrors(form);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    errorBox.hidden = true;
    clearFieldErrors(form);
    const payload = { username: username.value.trim(), password: $('[name=password]', form).value, role };
    const missing = {};
    if (!payload.username) missing.username = 'Ingresa tu usuario.';
    if (!payload.password) missing.password = 'Ingresa tu contraseña.';
    if (Object.keys(missing).length) return showFieldErrors(form, missing);

    const button = $('button[type=submit]', form);
    setLoading(button, true, 'Ingresando…');
    try {
      const { user } = await api.login(payload);
      session.set(user);
      navigate(session.homePath(), { replace: true });
    } catch (err) {
      setLoading(button, false);
      errorBox.textContent = err.message;
      errorBox.hidden = false;
      if (err.fields?.role) {
        // Rol equivocado con contraseña correcta: se ofrece cambiar de pestaña con un clic.
        const target = err.fields.role;
        const label = target === 'admin' ? 'Administrador' : 'Empleado';
        const fix = document.createElement('button');
        fix.type = 'button';
        fix.className = 'btn btn-secondary btn-sm';
        fix.style.marginTop = '10px';
        fix.style.display = 'flex';
        fix.textContent = `Cambiar a ${label}`;
        fix.addEventListener('click', () => {
          root.querySelector(`[data-role=${target}]`).click();
          $('[name=password]', form).focus();
        });
        errorBox.appendChild(fix);
      } else if (err.fields && Object.keys(err.fields).length) {
        showFieldErrors(form, err.fields);
      }
    }
  });

  return offTabs;
}
