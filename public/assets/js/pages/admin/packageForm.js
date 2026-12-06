// Pantallas 19 y 20: Agregar / editar paquete (con fotografía y eliminación confirmada).
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { navigate } from '../../core/router.js';
import { adminLayout } from '../../layouts/layouts.js';
import {
  ErrorState, Field, Loading, clearFieldErrors, confirmDialog, markInvalid, readImageFile, setLoading, showFieldErrors, toast,
} from '../../ui/components.js';
import { icons } from '../../ui/icons.js';

export default function PackageFormPage(root, { params }) {
  const { outlet, cleanup } = adminLayout(root, '/admin/paquetes');
  const editing = Boolean(params.id);
  let image = null; // data URL de una nueva foto
  let current = null;
  let dirty = false;

  function draw(pkg = {}) {
    render(
      outlet,
      html`<h1 class="page-title">${editing ? 'Editar paquete' : 'Agregar paquete'}</h1>
        <p class="page-subtitle">${editing ? 'Actualiza la información del servicio.' : 'Completa la información del servicio.'}</p>
        <a class="back-link" style="margin-top:20px" href="/admin/paquetes" data-link>${icons.arrowLeft()} Volver a paquetes</a>
        <form class="card form-card" novalidate>
          <h2>Información del paquete</h2>
          <div class="form-grid">
            ${Field({ name: 'name', label: 'Nombre del paquete', required: true, value: pkg.name ?? '', placeholder: 'Paquete 7 · Premium', attrs: 'maxlength="60"' })}
            ${Field({ name: 'price', label: 'Precio (MXN)', required: true, type: 'number', value: pkg.price ?? '', placeholder: '280', attrs: 'min="1" step="0.01" inputmode="decimal"' })}
            ${Field({ name: 'description', label: 'Descripción de lo que incluye', required: true, type: 'textarea', value: pkg.description ?? '', placeholder: 'Lavado completo, encerado y limpieza profunda de interiores.', attrs: 'maxlength="200"' })}
            <div class="field photo-box" data-field="image">
              <span class="field-label">Fotografía del paquete *</span>
              <div class="photo-preview ${pkg.imageUrl ? '' : 'empty'}" data-preview>
                ${pkg.imageUrl ? html`<img src="${pkg.imageUrl}" alt="Fotografía actual del paquete" />` : html`<span>${icons.image()}</span>`}
              </div>
              <input class="sr-only" type="file" id="photo" accept="image/jpeg,image/png,image/webp" />
              <label class="btn btn-secondary" for="photo" role="button" tabindex="0" data-photo-btn>${pkg.imageUrl ? 'Cambiar fotografía' : 'Cargar fotografía'}</label>
              <span class="field-error" role="alert" hidden></span>
              <span class="field-hint">JPG, PNG o WEBP · máximo 3 MB.</span>
            </div>
            <p class="form-note">${editing ? 'Las ventas anteriores conservan su precio original.' : 'El precio se aplicará únicamente a las ventas de este paquete.'}</p>
          </div>
          <div class="form-foot">
            ${editing ? html`<button class="btn btn-link danger left" type="button" data-delete>Eliminar paquete</button>` : ''}
            <a class="btn btn-secondary" href="/admin/paquetes" data-link data-cancel>Cancelar</a>
            <button class="btn btn-primary" type="submit">${editing ? 'Guardar cambios' : 'Guardar paquete'}</button>
          </div>
        </form>`
    );
  }

  async function init() {
    if (!editing) return draw();
    render(outlet, Loading('Cargando paquete…'));
    try {
      const { package: pkg } = await api.package(params.id);
      current = pkg;
      draw(pkg);
    } catch (err) {
      render(outlet, ErrorState(err.message, err.status !== 404));
    }
  }

  async function submit(form) {
    clearFieldErrors(form);
    const payload = {
      name: form.name.value.trim(),
      price: form.price.value === '' ? '' : Number(form.price.value),
      description: form.description.value.trim(),
    };
    const errors = {};
    if (!payload.name) errors.name = 'Escribe el nombre del paquete.';
    if (payload.price === '' || Number.isNaN(payload.price)) errors.price = 'Indica el precio del paquete.';
    else if (payload.price <= 0) errors.price = 'Ingresa un precio mayor a $0.';
    if (!payload.description) errors.description = 'Describe lo que incluye el paquete.';
    if (!editing && !image) errors.image = 'Carga una fotografía del paquete.';
    if (Object.keys(errors).length) return showFieldErrors(form, errors);
    if (image) payload.image = image;

    const btn = $('button[type=submit]', form);
    setLoading(btn, true, 'Guardando…');
    try {
      if (editing) await api.updatePackage(params.id, payload);
      else await api.createPackage(payload);
      dirty = false;
      toast(editing ? 'Cambios guardados correctamente' : 'Paquete agregado correctamente');
      navigate('/admin/paquetes');
    } catch (err) {
      setLoading(btn, false);
      if (err.fields && Object.keys(err.fields).length) showFieldErrors(form, err.fields);
      else toast(err.message, { type: 'error' });
    }
  }

  const offs = [
    cleanup,
    on(outlet, 'submit', 'form', (e, form) => {
      e.preventDefault();
      submit(form);
    }),
    on(outlet, 'input', 'form', () => (dirty = true)),
    on(outlet, 'keydown', '[data-photo-btn]', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        $('#photo', outlet).click();
      }
    }),
    on(outlet, 'change', '#photo', async (_, input) => {
      const file = input.files?.[0];
      if (!file) return;
      const form = input.form;
      try {
        image = await readImageFile(file);
        dirty = true;
        const preview = $('[data-preview]', outlet);
        preview.classList.remove('empty');
        preview.innerHTML = '';
        const img = document.createElement('img');
        img.src = image;
        img.alt = 'Vista previa de la nueva fotografía';
        preview.appendChild(img);
        $('[data-photo-btn]', outlet).textContent = 'Cambiar fotografía';
        const field = $('[data-field=image]', form);
        field.classList.remove('has-error');
        $('.field-error', field).hidden = true;
        markInvalid(field, false);
      } catch (err) {
        showFieldErrors(form, { image: err.message });
      } finally {
        input.value = '';
      }
    }),
    on(outlet, 'click', '[data-cancel]', async (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.stopPropagation();
      const discard = await confirmDialog({
        title: '¿Descartar cambios?',
        message: 'Tienes cambios sin guardar en este paquete. Si sales ahora se perderán.',
        confirmLabel: 'Descartar cambios',
        cancelLabel: 'Seguir editando',
      });
      if (discard) {
        dirty = false;
        navigate('/admin/paquetes');
      }
    }),
    on(outlet, 'click', '[data-delete]', async () => {
      const ok = await confirmDialog({
        title: '¿Eliminar paquete?',
        message: `“${current.name}” dejará de mostrarse en la venta. Las ventas registradas con este paquete se conservan en los reportes.`,
        confirmLabel: 'Eliminar paquete',
        action: () => api.deletePackage(current.id),
      });
      if (ok) {
        dirty = false;
        toast('Paquete eliminado correctamente');
        navigate('/admin/paquetes');
      }
    }),
    on(outlet, 'click', '[data-action=retry]', init),
  ];
  init();
  return () => offs.forEach((f) => f());
}
