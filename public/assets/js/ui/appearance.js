// Botones flotantes de Ayuda y Apariencia, presentes en todas las pantallas.
// Apariencia: tema (claro, oscuro, blanco y negro), modo para daltonismo, color principal y tamaño de letra.
// Las preferencias se guardan en este equipo; appearance-boot.js las aplica antes de pintar la página.
const T = window.AutolavadoTheme;
const THEMES = ['light', 'dark', 'bw'];
const SIZES = [0.9, 1, 1.15, 1.3, 1.5];
const ACCENTS = [
  { hex: '#d9571a', name: 'Naranja (original)' },
  { hex: '#1f6fd1', name: 'Azul' },
  { hex: '#1e8a4c', name: 'Verde' },
  { hex: '#7a3fc4', name: 'Morado' },
  { hex: '#c2306b', name: 'Rosa' },
  { hex: '#0f8a8a', name: 'Turquesa' },
  { hex: '#5b6b7d', name: 'Gris' },
];
const SUPPORT = { email: '20253ds066@utez.edu.mx', phone: '7774406701', phoneLabel: '777 440 6701' };

const root = document.documentElement;

function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* sin almacenamiento: solo dura esta visita */ }
}
const currentTheme = () => (THEMES.includes(root.getAttribute('data-theme')) ? root.getAttribute('data-theme') : 'light');
const currentSize = () => {
  const v = parseFloat(getComputedStyle(root).getPropertyValue('--fs'));
  return SIZES.includes(v) ? v : 1;
};
const currentAccent = () => {
  const v = (T.read(T.KEYS.accent) || '').toLowerCase();
  return T.isHex(v) ? v : T.DEFAULT_ACCENT;
};
const cvdOn = () => root.getAttribute('data-cvd') === 'on';

function setTheme(theme) {
  if (theme === 'light') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
  write(T.KEYS.theme, theme);
  T.applyAccent(currentAccent(), theme); // el tono del texto de acento depende del fondo
}
function setSize(size) {
  root.style.setProperty('--fs', String(size));
  write(T.KEYS.size, String(size));
}
function setAccent(hex) {
  write(T.KEYS.accent, hex.toLowerCase());
  T.applyAccent(hex.toLowerCase(), currentTheme());
}
function setCvd(on) {
  if (on) root.setAttribute('data-cvd', 'on');
  else root.removeAttribute('data-cvd');
  write(T.KEYS.cvd, on ? 'on' : 'off');
}

const svg = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const ICONS = {
  appearance: svg('<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/>'),
  help: svg('<circle cx="12" cy="12" r="9.5"/><path d="M9.2 9.3a2.9 2.9 0 0 1 5.6 1c0 1.9-2.8 2.5-2.8 4"/><circle cx="12" cy="17.6" r=".6" fill="currentColor"/>'),
  mail: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>'),
  phone: svg('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
};

function build() {
  const dock = document.createElement('div');
  dock.className = 'a11y-dock';
  dock.innerHTML = `
    <div class="a11y-panel" id="help-panel" role="dialog" aria-labelledby="help-title" hidden>
      <h2 id="help-title">¿Necesitas ayuda?</h2>
      <p class="lead-text">Si tienes un problema con el sistema, comunícate con soporte:</p>
      <ul class="help-contacts">
        <li><a href="mailto:${SUPPORT.email}">${ICONS.mail}<span><small>Correo</small><strong>${SUPPORT.email}</strong></span></a></li>
        <li><a href="tel:+52${SUPPORT.phone}">${ICONS.phone}<span><small>Teléfono</small><strong>${SUPPORT.phoneLabel}</strong></span></a></li>
      </ul>
    </div>
    <div class="a11y-panel" id="a11y-panel" role="dialog" aria-labelledby="a11y-title" hidden>
      <h2 id="a11y-title">Apariencia</h2>
      <fieldset>
        <legend>Colores</legend>
        <div class="a11y-themes">
          <button type="button" data-theme-opt="light"><span class="a11y-swatch light" aria-hidden="true"></span>Claro</button>
          <button type="button" data-theme-opt="dark"><span class="a11y-swatch dark" aria-hidden="true"></span>Oscuro</button>
          <button type="button" data-theme-opt="bw"><span class="a11y-swatch bw" aria-hidden="true"></span>Blanco y negro</button>
        </div>
        <label class="a11y-switch"><input type="checkbox" data-cvd-toggle /><span>Modo para daltonismo<small>Cambia rojo y verde por azul y púrpura, y agrega símbolos a los estados.</small></span></label>
      </fieldset>
      <fieldset>
        <legend>Color principal</legend>
        <div class="a11y-accents">
          ${ACCENTS.map((a) => `<button type="button" data-accent="${a.hex}" aria-label="${a.name}" title="${a.name}"><span class="dot" style="background:${a.hex}" aria-hidden="true"></span></button>`).join('')}
          <label title="Elegir otro color"><span class="dot custom-dot" aria-hidden="true"></span><input type="color" data-accent-custom aria-label="Elegir otro color" /></label>
        </div>
      </fieldset>
      <fieldset>
        <legend>Tamaño de letra</legend>
        <div class="a11y-size">
          <button type="button" class="smaller" data-size-step="-1" aria-label="Reducir letra">A−</button>
          <output aria-live="polite" aria-label="Tamaño de letra actual"></output>
          <button type="button" class="bigger" data-size-step="1" aria-label="Aumentar letra">A+</button>
        </div>
      </fieldset>
      <button type="button" class="btn btn-secondary btn-sm a11y-reset" data-appearance-reset>Restablecer apariencia</button>
    </div>
    <div class="dock-buttons">
      <button type="button" class="a11y-fab help-fab" data-panel="help-panel" aria-expanded="false" aria-controls="help-panel" aria-label="Ayuda: contacto de soporte">${ICONS.help}</button>
      <button type="button" class="a11y-fab" data-panel="a11y-panel" aria-expanded="false" aria-controls="a11y-panel" aria-label="Apariencia: colores y tamaño de letra">${ICONS.appearance}<span>Apariencia</span></button>
    </div>`;
  document.body.appendChild(dock);

  const panels = [...dock.querySelectorAll('.a11y-panel')];
  const fabs = [...dock.querySelectorAll('[data-panel]')];
  const output = dock.querySelector('output');
  const smaller = dock.querySelector('[data-size-step="-1"]');
  const bigger = dock.querySelector('[data-size-step="1"]');
  const cvdBox = dock.querySelector('[data-cvd-toggle]');
  const custom = dock.querySelector('[data-accent-custom]');

  function sync() {
    const theme = currentTheme();
    dock.querySelectorAll('[data-theme-opt]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeOpt === theme)));
    const accent = currentAccent();
    let preset = false;
    dock.querySelectorAll('[data-accent]').forEach((b) => {
      const on = b.dataset.accent === accent;
      preset ||= on;
      b.setAttribute('aria-pressed', String(on));
    });
    custom.value = accent;
    custom.closest('label').classList.toggle('is-active', !preset);
    cvdBox.checked = cvdOn();
    const size = currentSize();
    output.textContent = `${Math.round(size * 100)} %`;
    smaller.disabled = size <= SIZES[0];
    bigger.disabled = size >= SIZES[SIZES.length - 1];
  }

  function openPanel(id) {
    panels.forEach((p) => { p.hidden = p.id !== id; });
    fabs.forEach((f) => f.setAttribute('aria-expanded', String(f.dataset.panel === id)));
    if (id) {
      sync();
      const panel = document.getElementById(id);
      (panel.querySelector('[aria-pressed="true"]') || panel.querySelector('a, button, input'))?.focus();
    }
  }
  const openId = () => panels.find((p) => !p.hidden)?.id || null;

  dock.addEventListener('click', (event) => {
    const fab = event.target.closest('[data-panel]');
    if (fab) { openPanel(openId() === fab.dataset.panel ? null : fab.dataset.panel); return; }
    const themeBtn = event.target.closest('[data-theme-opt]');
    if (themeBtn) { setTheme(themeBtn.dataset.themeOpt); sync(); return; }
    const accentBtn = event.target.closest('[data-accent]');
    if (accentBtn) { setAccent(accentBtn.dataset.accent); sync(); return; }
    const stepBtn = event.target.closest('[data-size-step]');
    if (stepBtn) {
      const i = SIZES.indexOf(currentSize()) + Number(stepBtn.dataset.sizeStep);
      setSize(SIZES[Math.min(Math.max(i, 0), SIZES.length - 1)]);
      sync();
      return;
    }
    if (event.target.closest('[data-appearance-reset]')) {
      setCvd(false);
      setSize(1);
      setAccent(T.DEFAULT_ACCENT);
      setTheme('light');
      sync();
    }
  });
  cvdBox.addEventListener('change', () => { setCvd(cvdBox.checked); sync(); });
  custom.addEventListener('input', () => { setAccent(custom.value); sync(); });

  document.addEventListener('keydown', (event) => {
    const id = openId();
    if (event.key === 'Escape' && id) {
      openPanel(null);
      dock.querySelector(`[data-panel="${id}"]`).focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (openId() && !dock.contains(event.target)) openPanel(null);
  });
  sync();
}

build();
