// Arranque de la aplicación.
import { api, onUnauthorized } from './core/api.js';
import { session } from './core/session.js';
import { defineRoute, navigate, startRouter } from './core/router.js';
import { markInvalid, toast } from './ui/components.js';
import './ui/appearance.js';

const EMPLOYEE = ['employee'];
const ADMIN = ['admin'];

defineRoute('/login', { load: () => import('./pages/login.js') });
defineRoute('/venta', { roles: EMPLOYEE, load: () => import('./pages/employee/sale.js') });
defineRoute('/venta/cancelacion', { roles: EMPLOYEE, load: () => import('./pages/employee/cancelRequest.js') });
defineRoute('/admin/corte', { roles: ADMIN, load: () => import('./pages/admin/dayCut.js') });
defineRoute('/admin/reportes', { roles: ADMIN, load: () => import('./pages/admin/reports.js') });
defineRoute('/admin/ventas-empleado', { roles: ADMIN, load: () => import('./pages/admin/salesByEmployee.js') });
defineRoute('/admin/solicitudes', { roles: ADMIN, load: () => import('./pages/admin/cancellations.js') });
defineRoute('/admin/paquetes', { roles: ADMIN, load: () => import('./pages/admin/packages.js') });
defineRoute('/admin/paquetes/nuevo', { roles: ADMIN, load: () => import('./pages/admin/packageForm.js') });
defineRoute('/admin/paquetes/:id', { roles: ADMIN, load: () => import('./pages/admin/packageForm.js') });
defineRoute('/admin/promocion', { roles: ADMIN, load: () => import('./pages/admin/promotion.js') });
defineRoute('/admin/empleados', { roles: ADMIN, load: () => import('./pages/admin/employees.js') });
defineRoute('/admin/empleados/nuevo', { roles: ADMIN, load: () => import('./pages/admin/employeeForm.js') });
defineRoute('/admin/empleados/:id', { roles: ADMIN, load: () => import('./pages/admin/employeeForm.js') });

onUnauthorized(() => {
  if (!session.user) return;
  session.clear();
  toast('Tu sesión expiró. Inicia sesión de nuevo.', { type: 'error' });
  navigate('/login', { replace: true });
});

// Al corregir un campo con error se quita el mensaje de inmediato.
document.addEventListener('input', (event) => {
  const field = event.target.closest?.('.field.has-error');
  if (!field) return;
  field.classList.remove('has-error');
  const err = field.querySelector('.field-error');
  if (err) err.hidden = true;
  markInvalid(field, false);
});

async function boot() {
  try {
    const { user } = await api.me();
    session.set(user);
  } catch {
    session.clear();
  }
  await startRouter(document.getElementById('app'));
}

boot();
