// Pantalla 23: Registrar empleado (y edición de un empleado existente).
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { todayKey } from '../../core/format.js';
import { navigate } from '../../core/router.js';
import { adminLayout } from '../../layouts/layouts.js';
import { ErrorState, Field, Loading, SelectField, clearFieldErrors, formData, setLoading, showFieldErrors, toast } from '../../ui/components.js';
import { icons } from '../../ui/icons.js';

export default function EmployeeFormPage(root, { params }) {
  const { outlet, cleanup } = adminLayout(root, '/admin/empleados');
  const editing = Boolean(params.id);

  function draw(emp = {}) {
    render(
      outlet,
      html`<h1 class="page-title">${editing ? 'Editar empleado' : 'Registrar empleado'}</h1>
        <p class="page-subtitle">${editing ? 'Actualiza los datos de contacto y acceso.' : 'Crea una cuenta interna para un nuevo integrante.'}</p>
        <a class="back-link" style="margin-top:20px" href="/admin/empleados" data-link>${icons.arrowLeft()} Volver a empleados</a>
        <form class="card form-card" novalidate autocomplete="off">
          <h2>Datos de acceso y contacto</h2>
          <div class="form-grid even">
            ${Field({ name: 'username', label: 'Usuario', required: !editing, value: emp.username ?? '', placeholder: 'sofia.hernandez', attrs: `maxlength="30" autocapitalize="none" spellcheck="false" ${editing ? 'disabled' : ''}` })}
            ${Field({ name: 'password', label: editing ? 'Nueva contraseña' : 'Contraseña', required: !editing, type: 'password', placeholder: editing ? 'Déjala vacía para conservarla' : 'Mínimo 8 caracteres', attrs: 'autocomplete="new-password" maxlength="72"' })}
            ${Field({ name: 'fullName', label: 'Nombre completo', required: true, value: emp.fullName ?? '', placeholder: 'Sofía Hernández', attrs: 'maxlength="80" autocomplete="off"' })}
            ${Field({ name: 'phone', label: 'Teléfono', required: true, type: 'tel', value: emp.phone ?? '', placeholder: '55 5678 9014', attrs: 'maxlength="14" inputmode="tel"' })}
            ${Field({ name: 'hireDate', label: 'Fecha de ingreso', required: true, type: 'date', value: emp.hireDate ?? todayKey() })}
            ${SelectField({ name: 'shift', label: 'Turno', required: true, value: emp.shift ?? '', options: ['Matutino', 'Vespertino'], placeholder: 'Selecciona el turno' })}
          </div>
          <p class="form-note" style="margin-top:18px">La cuenta tendrá el rol de empleado.</p>
          <div class="form-foot">
            <a class="btn btn-secondary" href="/admin/empleados" data-link>Cancelar</a>
            <button class="btn btn-primary" type="submit">${editing ? 'Guardar cambios' : 'Registrar empleado'}</button>
          </div>
        </form>`
    );
  }

  async function init() {
    if (!editing) return draw();
    render(outlet, Loading('Cargando empleado…'));
    try {
      const { employee } = await api.employee(params.id);
      draw(employee);
    } catch (err) {
      render(outlet, ErrorState(err.message, err.status !== 404));
    }
  }

  function localErrors(data) {
    const e = {};
    if (!editing) {
      if (!data.username) e.username = 'Escribe el usuario.';
      else if (!/^[a-zA-Z0-9._-]{3,30}$/.test(data.username)) e.username = 'Usa de 3 a 30 caracteres: letras, números, punto, guion o guion bajo.';
      if (!data.password) e.password = 'Escribe una contraseña.';
    }
    if (data.password && data.password.length < 8) e.password = 'La contraseña debe tener al menos 8 caracteres.';
    if (!data.fullName) e.fullName = 'Escribe el nombre completo.';
    const digits = (data.phone || '').replace(/\D/g, '');
    if (!digits) e.phone = 'Escribe el teléfono.';
    else if (digits.length !== 10) e.phone = 'El teléfono debe tener 10 dígitos.';
    if (!data.hireDate) e.hireDate = 'Indica la fecha de ingreso.';
    if (!data.shift) e.shift = 'Selecciona el turno.';
    return e;
  }

  const offs = [
    cleanup,
    on(outlet, 'submit', 'form', async (e, form) => {
      e.preventDefault();
      clearFieldErrors(form);
      const data = Object.fromEntries(Object.entries(formData(form)).map(([k, v]) => [k, typeof v === 'string' && k !== 'password' ? v.trim() : v]));
      const errors = localErrors(data);
      if (Object.keys(errors).length) return showFieldErrors(form, errors);
      if (editing && !data.password) delete data.password;
      const btn = $('button[type=submit]', form);
      setLoading(btn, true, 'Guardando…');
      try {
        if (editing) await api.updateEmployee(params.id, data);
        else await api.createEmployee(data);
        toast(editing ? 'Cambios guardados correctamente' : 'Empleado registrado correctamente');
        navigate('/admin/empleados');
      } catch (err) {
        setLoading(btn, false);
        if (err.fields && Object.keys(err.fields).length) showFieldErrors(form, err.fields);
        else toast(err.message, { type: 'error' });
      }
    }),
    on(outlet, 'click', '[data-action=retry]', init),
  ];
  init();
  return () => offs.forEach((f) => f());
}
