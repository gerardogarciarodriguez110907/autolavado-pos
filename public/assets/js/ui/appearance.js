// Control de apariencia: tema (claro, oscuro, blanco y negro) y tamaño de letra.
// Las preferencias se guardan en este equipo y se aplican en todas las pantallas, incluido el inicio de sesión.
const THEME_KEY = 'autolavado.tema';
const SIZE_KEY = 'autolavado.letra';
const THEMES = ['light', 'dark', 'bw'];
const SIZES = [0.9, 1, 1.15, 1.3, 1.5];

const root = document.documentElement;

function read(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key, value) {
  try { localStorage.setItem(key, value); } catch { /* sin almacenamiento: solo dura esta visita */ }
}

function currentTheme() {
  const t = root.getAttribute('data-theme');
  return THEMES.includes(t) ? t : 'light';
}
function currentSize() {
  const v = parseFloat(getComputedStyle(root).getPropertyValue('--fs'));
  return SIZES.includes(v) ? v : 1;
}

function setTheme(theme) {
  if (theme === 'light') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
  write(THEME_KEY, theme);
}
function setSize(size) {
  root.style.setProperty('--fs', String(size));
  write(SIZE_KEY, String(size));
}

const ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/></svg>`;

function build() {
  const dock = document.createElement('div');
  dock.className = 'a11y-dock';
  dock.innerHTML = `
    <div class="a11y-panel" id="a11y-panel" role="dialog" aria-labelledby="a11y-title" hidden>
      <h2 id="a11y-title">Apariencia</h2>
      <fieldset>
        <legend>Colores</legend>
        <div class="a11y-themes">
          <button type="button" data-theme-opt="light"><span class="a11y-swatch light" aria-hidden="true"></span>Claro</button>
          <button type="button" data-theme-opt="dark"><span class="a11y-swatch dark" aria-hidden="true"></span>Oscuro</button>
          <button type="button" data-theme-opt="bw"><span class="a11y-swatch bw" aria-hidden="true"></span>Blanco y negro</button>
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
    <button type="button" class="a11y-fab" aria-expanded="false" aria-controls="a11y-panel" aria-label="Apariencia: colores y tamaño de letra">${ICON}<span>Apariencia</span></button>`;
  document.body.appendChild(dock);

  const fab = dock.querySelector('.a11y-fab');
  const panel = dock.querySelector('.a11y-panel');
  const output = dock.querySelector('output');
  const smaller = dock.querySelector('[data-size-step="-1"]');
  const bigger = dock.querySelector('[data-size-step="1"]');

  function sync() {
    const theme = currentTheme();
    dock.querySelectorAll('[data-theme-opt]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeOpt === theme)));
    const size = currentSize();
    output.textContent = `${Math.round(size * 100)} %`;
    smaller.disabled = size <= SIZES[0];
    bigger.disabled = size >= SIZES[SIZES.length - 1];
  }

  function open(state) {
    panel.hidden = !state;
    fab.setAttribute('aria-expanded', String(state));
    if (state) {
      sync();
      panel.querySelector('[aria-pressed="true"]')?.focus();
    }
  }

  fab.addEventListener('click', () => open(panel.hidden));
  dock.addEventListener('click', (event) => {
    const themeBtn = event.target.closest('[data-theme-opt]');
    if (themeBtn) { setTheme(themeBtn.dataset.themeOpt); sync(); return; }
    const stepBtn = event.target.closest('[data-size-step]');
    if (stepBtn) {
      const i = SIZES.indexOf(currentSize()) + Number(stepBtn.dataset.sizeStep);
      setSize(SIZES[Math.min(Math.max(i, 0), SIZES.length - 1)]);
      sync();
      return;
    }
    if (event.target.closest('[data-appearance-reset]')) { setTheme('light'); setSize(1); sync(); }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) { open(false); fab.focus(); }
  });
  document.addEventListener('click', (event) => {
    if (!panel.hidden && !dock.contains(event.target)) open(false);
  });
  sync();
}

build();
