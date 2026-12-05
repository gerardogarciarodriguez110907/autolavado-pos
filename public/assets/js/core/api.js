// Cliente HTTP para la API del backend.

export class ApiError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields || {};
  }
}

const listeners = new Set();
// Permite reaccionar globalmente cuando la sesión expira (401).
export const onUnauthorized = (fn) => listeners.add(fn);

async function request(method, url, body) {
  let response;
  try {
    response = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor. Verifica que esté en ejecución.');
  }
  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  if (!response.ok) {
    const error = new ApiError(response.status, data.error || 'Ocurrió un error inesperado.', data.fields);
    if (response.status === 401 && !url.endsWith('/auth/login')) listeners.forEach((fn) => fn(error));
    throw error;
  }
  return data;
}

const qs = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  const text = s.toString();
  return text ? `?${text}` : '';
};

export const api = {
  login: (payload) => request('POST', '/api/auth/login', payload),
  logout: () => request('POST', '/api/auth/logout', {}),
  me: () => request('GET', '/api/auth/me'),

  packages: () => request('GET', '/api/packages'),
  package: (id) => request('GET', `/api/packages/${id}`),
  createPackage: (payload) => request('POST', '/api/packages', payload),
  updatePackage: (id, payload) => request('PUT', `/api/packages/${id}`, payload),
  deletePackage: (id) => request('DELETE', `/api/packages/${id}`),

  promotion: () => request('GET', '/api/promotion'),
  updatePromotion: (payload) => request('PUT', '/api/promotion', payload),
  card: (code) => request('GET', `/api/cards/${encodeURIComponent(code)}`),
  issueCard: () => request('POST', '/api/cards', {}),

  createSale: (payload) => request('POST', '/api/sales', payload),
  mySales: (search) => request('GET', `/api/sales/mine${qs({ search })}`),
  sale: (id) => request('GET', `/api/sales/${id}`),
  ticketPdfUrl: (id) => `/api/sales/${id}/ticket.pdf`,

  requestCancellation: (payload) => request('POST', '/api/cancellations', payload),
  cancellations: (status) => request('GET', `/api/cancellations${qs({ status })}`),
  approveCancellation: (id) => request('POST', `/api/cancellations/${id}/approve`, {}),
  rejectCancellation: (id) => request('POST', `/api/cancellations/${id}/reject`, {}),

  dayReport: (date) => request('GET', `/api/reports/day${qs({ date })}`),
  rangeReport: (from, to) => request('GET', `/api/reports/range${qs({ from, to })}`),
  byEmployeeReport: (date) => request('GET', `/api/reports/by-employee${qs({ date })}`),

  employees: () => request('GET', '/api/employees'),
  employee: (id) => request('GET', `/api/employees/${id}`),
  createEmployee: (payload) => request('POST', '/api/employees', payload),
  updateEmployee: (id, payload) => request('PUT', `/api/employees/${id}`, payload),
  deleteEmployee: (id) => request('DELETE', `/api/employees/${id}`),
};
