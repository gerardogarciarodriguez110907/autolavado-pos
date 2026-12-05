import { raw } from '../core/dom.js';

const svg = (body, { size = 18, stroke = 1.8, viewBox = '0 0 24 24' } = {}) =>
  raw(
    `<svg width="${size}" height="${size}" viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
  );

// Logotipo del autolavado: frente de auto con destellos naranjas.
export const logo = (size = 30) =>
  raw(`<svg class="brand-icon" width="${size}" height="${size}" viewBox="0 0 32 32" fill="none" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7.5 6.2 9.3 9M16 4.5v3.4M24.5 6.2 22.7 9" stroke="#D9571A" stroke-width="2.2"/>
    <path d="M7 20.5 9.4 13.6A2.4 2.4 0 0 1 11.7 12h8.6a2.4 2.4 0 0 1 2.3 1.6L25 20.5" stroke="#113C5F" stroke-width="2.2"/>
    <path d="M5 20.5h22v4.2H5z" stroke="#113C5F" stroke-width="2.2"/>
    <path d="M9 24.7V28M23 24.7V28" stroke="#113C5F" stroke-width="2.2"/>
  </svg>`);

export const icons = {
  dashboard: () => svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>'),
  calendar: () => svg('<rect x="4" y="5" width="16" height="15" rx="1.5"/><path d="M8 3v4M16 3v4M4 10h16M8 14h3M13 14h3"/>'),
  receipt: () => svg('<path d="M7 4h11v16H7z"/><path d="M4 7h3M4 11h3M4 15h3M10 8h5M10 12h5M10 16h3"/>'),
  cancel: () => svg('<circle cx="12" cy="12" r="8.5"/><path d="m9 9 6 6M15 9l-6 6"/>'),
  box: () => svg('<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>'),
  promo: () => svg('<rect x="3.5" y="6" width="17" height="12" rx="1.5"/><path d="M3.5 10h17M7 14.5h4"/>'),
  users: () => svg('<circle cx="9" cy="8.5" r="3.5"/><path d="M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5"/><path d="M15.5 5.3a3.5 3.5 0 0 1 0 6.4M17.5 14.8c1.8.7 3 2.5 3.5 5.2"/>'),
  check: (size = 16) => svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', { size, stroke: 2.4 }),
  star: (size = 18) => raw(`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/></svg>`),
  arrowLeft: () => svg('<path d="M19 12H5M11 6l-6 6 6 6"/>', { size: 14, stroke: 2 }),
  alert: () => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5h.01"/>', { size: 22 }),
  inbox: () => svg('<path d="M4 13.5 6.5 5h11l2.5 8.5V19H4z"/><path d="M4 13.5h5l1 2h4l1-2h5"/>', { size: 22 }),
  menu: () => svg('<path d="M4 7h16M4 12h16M4 17h16"/>', { size: 20 }),
  image: () => svg('<rect x="3.5" y="5" width="17" height="14" rx="1.5"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 4 3.5 2.5-2 4.5 3.5"/>', { size: 26, stroke: 1.5 }),
};
