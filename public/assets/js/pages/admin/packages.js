// Pantallas 18 y 29: Gestión de paquetes.
import { html, render, $, on } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { formatMoney, plural } from '../../core/format.js';
import { adminLayout } from '../../layouts/layouts.js';
import { EmptyState, ErrorState, Loading } from '../../ui/components.js';
import { navigate } from '../../core/router.js';

export default function PackagesPage(root) {
  const { outlet, cleanup } = adminLayout(root, '/admin/paquetes');

  render(
    outlet,
    html`<h1 class="page-title">Paquetes</h1>
      <p class="page-subtitle">Administra los servicios y precios del autolavado.</p>
      <div class="toolbar">
        <span class="muted" data-count></span>
        <a class="btn btn-primary" href="/admin/paquetes/nuevo" data-link>Agregar paquete</a>
      </div>
      <div class="card list-card" data-list></div>`
  );

  async function load() {
    const box = $('[data-list]', outlet);
    render(box, Loading('Cargando paquetes…'));
    try {
      const { packages } = await api.packages();
      $('[data-count]', outlet).textContent = `${plural(packages.length, 'paquete disponible', 'paquetes disponibles')}`;
      if (!packages.length) return render(box, EmptyState('No hay paquetes registrados', 'Agrega el primer paquete para empezar a vender.'));
      render(
        box,
        html`<div class="table-wrap" tabindex="0" role="region" aria-label="Tabla (se puede desplazar horizontalmente)"><table class="table">
          <thead><tr><th>Paquete</th><th>Incluye</th><th>Precio</th><th>Acciones</th></tr></thead>
          <tbody>${packages.map(
            (p) => html`<tr>
              <td><div class="pkg-cell"><img src="${p.imageUrl}" alt="" loading="lazy" />${p.name}</div></td>
              <td class="desc-cell">${p.description}</td>
              <td class="price-cell">${formatMoney(p.price)}</td>
              <td><button class="btn btn-secondary btn-sm" type="button" data-edit="${p.id}">Editar</button></td>
            </tr>`
          )}</tbody></table></div>`
      );
    } catch (err) {
      render(box, ErrorState(err.message));
    }
  }

  const offs = [
    cleanup,
    on(outlet, 'click', '[data-edit]', (_, btn) => navigate(`/admin/paquetes/${btn.dataset.edit}`)),
    on(outlet, 'click', '[data-action=retry]', load),
  ];
  load();
  return () => offs.forEach((f) => f());
}
