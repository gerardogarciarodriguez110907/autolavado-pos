import { badRequest } from './errors.js';
import { isValidDateKey } from './dates.js';

// Validador sencillo: cada regla devuelve un mensaje de error o null.
export function validate(input, rules) {
  const errors = {};
  const data = {};
  for (const [field, checks] of Object.entries(rules)) {
    let value = input?.[field];
    if (typeof value === 'string') value = value.trim();
    for (const check of checks) {
      const message = check(value, input);
      if (message) {
        errors[field] = message;
        break;
      }
    }
    data[field] = value;
  }
  if (Object.keys(errors).length > 0) {
    throw badRequest('Revisa los campos marcados.', errors);
  }
  return data;
}

const isEmpty = (v) => v === undefined || v === null || v === '';

export const required = (message = 'Este campo es obligatorio.') => (v) => (isEmpty(v) ? message : null);

export const maxLength = (n, message) => (v) =>
  !isEmpty(v) && String(v).length > n ? message || `Máximo ${n} caracteres.` : null;

export const minLength = (n, message) => (v) =>
  !isEmpty(v) && String(v).length < n ? message || `Mínimo ${n} caracteres.` : null;

export const pattern = (regex, message) => (v) => (!isEmpty(v) && !regex.test(String(v)) ? message : null);

export const integerBetween = (min, max, message) => (v) => {
  if (isEmpty(v)) return null;
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? null : message || `Ingresa un número entre ${min} y ${max}.`;
};

export const moneyBetween = (min, max, message) => (v) => {
  if (isEmpty(v)) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max && Math.round(n * 100) === n * 100
    ? null
    : message || `Ingresa un importe entre ${min} y ${max}.`;
};

export const oneOf = (values, message) => (v) => (isEmpty(v) || values.includes(v) ? null : message);

export const dateKey = (message = 'Ingresa una fecha válida.') => (v) => (isEmpty(v) || isValidDateKey(v) ? null : message);
