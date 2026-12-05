const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const WEEKDAYS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const money = new Intl.NumberFormat('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export const formatMoney = (value) => `$${money.format(Number(value) || 0)}`;

const pad = (n) => String(n).padStart(2, '0');

export function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function shiftDays(key, days) {
  const [y, m, d] = key.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function parts(value) {
  const [date, time = ''] = String(value).split(' ');
  const [y, m, d] = date.split('-').map(Number);
  return { y, m, d, time: time.slice(0, 5) };
}

export const formatTime = (value) => parts(value).time;

// 17 nov 2026
export function formatShortDate(value) {
  const { y, m, d } = parts(value);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}

// 17 de noviembre de 2026
export function formatLongDate(value) {
  const { y, m, d } = parts(value);
  return `${d} de ${MONTHS[m - 1]} de ${y}`;
}

// 17 de noviembre de 2026 · 10:46
export const formatDateTime = (value) => `${formatLongDate(value)} · ${formatTime(value)}`;

// Miércoles 11 de noviembre
export function formatWeekdayDate(key) {
  const { y, m, d } = parts(key);
  const weekday = WEEKDAYS[new Date(y, m - 1, d).getDay()];
  return `${weekday} ${d} de ${MONTHS[m - 1]}`;
}

// 11 al 17 de noviembre de 2026 · 7 días
export function formatRange(from, to, days) {
  const a = parts(from);
  const b = parts(to);
  const left = a.y === b.y && a.m === b.m ? `${a.d}` : a.y === b.y ? `${a.d} de ${MONTHS[a.m - 1]}` : formatLongDate(from);
  return `${left} al ${formatLongDate(to)} · ${days} ${days === 1 ? 'día' : 'días'}`;
}

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
