// Pantalla 25: Ticket digital (variantes con y sin tarjeta, lavado gratis).
import { html, $ } from '../../core/dom.js';
import { api } from '../../core/api.js';
import { formatDateTime, formatMoney } from '../../core/format.js';
import { Brand, StatusPill, openModal } from '../../ui/components.js';

export function TicketView(sale, { allowNewSale = true } = {}) {
  return html`
    ${Brand()}
    <h2 class="t-title" id="ticket-title">Venta registrada</h2>
    <p class="t-folio">Ticket digital · ${sale.folio}</p>
    ${sale.status === 'cancelada' ? html`<div class="cancelled">${StatusPill('cancelada')}</div>` : ''}
    <hr />
    <dl>
      <div><dt>Fecha y hora</dt><dd>${formatDateTime(sale.createdAt)}</dd></div>
      <div><dt>Atendió</dt><dd>${sale.employeeName}</dd></div>
      <div><dt>Paquete</dt><dd class="pkg">${sale.packageName}</dd></div>
    </dl>
    <div class="total"><span>Importe total</span><strong>${formatMoney(sale.amount)}</strong></div>
    ${sale.cardCode
      ? html`<div class="card-box">
          <div class="row"><span>${sale.cardCode}</span><span>${sale.visitNumber} de ${sale.visitsRequired} visitas</span></div>
          <p>${sale.isFree ? 'Lavado gratuito aplicado por promoción' : 'Visitas acumuladas al confirmar esta venta'}</p>
        </div>`
      : ''}
    <p class="no-fiscal">Ticket sin validez fiscal</p>
    <div class="actions">
      <button class="btn btn-secondary" type="button" data-print>Imprimir</button>
      <a class="btn btn-primary" href="${api.ticketPdfUrl(sale.id)}" download="ticket-${sale.folio}.pdf" data-pdf>Descargar PDF</a>
    </div>
    <button class="btn btn-secondary btn-new" type="button" data-new autofocus>${allowNewSale ? 'Nueva venta' : 'Cerrar'}</button>
    <p class="thanks">Gracias por confiar en nuestro autolavado.</p>`;
}

export function openTicket(sale, { onNewSale, allowNewSale = true } = {}) {
  const modal = openModal(TicketView(sale, { allowNewSale }), { className: 'ticket', labelledBy: 'ticket-title', onClose: () => onNewSale?.() });
  $('[data-print]', modal.el).addEventListener('click', () => {
    document.body.classList.add('printing-ticket');
    const done = () => {
      document.body.classList.remove('printing-ticket');
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
    setTimeout(done, 1000);
  });
  $('[data-new]', modal.el).addEventListener('click', () => modal.close());
  return modal;
}
