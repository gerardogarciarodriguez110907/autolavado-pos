// Utilidades de fechas. Todas las fechas se guardan en hora local del equipo
// con formato 'YYYY-MM-DD HH:MM:SS' para poder agrupar por día fácilmente.

const pad = (n) => String(n).padStart(2, '0');

export function toLocalDateTime(date = new Date()) {
  return `${toLocalDate(date)} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function toLocalDate(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseLocalDateTime(value) {
  const [d, t = '00:00:00'] = String(value).split(' ');
  const [y, m, day] = d.split('-').map(Number);
  const [h, min, s] = t.split(':').map(Number);
  return new Date(y, m - 1, day, h, min, s || 0);
}

export function isValidDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function addDays(date, days) {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function daysBetween(from, to) {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / 86400000);
}

export function eachDay(fromKey, toKey) {
  const days = [];
  let cursor = parseLocalDateTime(fromKey);
  const end = parseLocalDateTime(toKey);
  while (cursor <= end) {
    days.push(toLocalDate(cursor));
    cursor = addDays(cursor, 1);
  }
  return days;
}
