import { badRequest, conflict } from '../lib/errors.js';
import { transaction } from '../db/database.js';
import { addDays, daysBetween, parseLocalDateTime, toLocalDateTime } from '../lib/dates.js';

export const CARD_CODE_REGEX = /^AL-\d{4}$/;

// Acepta variantes frecuentes al teclear: "al0001", "AL 0001", "AL-1" o solo "0001".
export function normalizeCardCode(code) {
  const raw = String(code ?? '').trim().toUpperCase().replace(/[\s_.]/g, '');
  if (!raw) throw badRequest('Revisa los campos marcados.', { cardCode: 'Teclea el código de la tarjeta.' });
  const m = /^(?:AL-?)?(\d{1,4})$/.exec(raw);
  const value = m ? `AL-${m[1].padStart(4, '0')}` : raw;
  if (!CARD_CODE_REGEX.test(value)) {
    throw badRequest('Revisa los campos marcados.', { cardCode: 'El código debe tener el formato AL-0000.' });
  }
  return value;
}

/*
 * Estados posibles de una tarjeta al consultarla:
 *  - nueva:    no existe; al confirmar la venta se registra y cuenta la primera visita.
 *  - vigente:  periodo activo con visitas acumuladas.
 *  - gratis:   esta visita completa el ciclo; aplica el paquete más económico en $0.
 *  - vencida:  el periodo terminó; el conteo se reinicia y esta venta es la primera visita.
 *  - reinicio: el ciclo anterior ya se completó con un lavado gratis; inicia uno nuevo.
 */
export function createCardService(db, promotionService) {
  const findCard = db.prepare('SELECT * FROM cards WHERE code = ? COLLATE NOCASE');
  const countVisits = db.prepare(
    `SELECT COUNT(*) AS n FROM sales WHERE card_id = ? AND status = 'vigente' AND created_at >= ?`
  );
  const countAllVisits = db.prepare(`SELECT COUNT(*) AS n FROM sales WHERE card_id = ? AND status = 'vigente'`);
  const insertCard = db.prepare('INSERT INTO cards (code, period_start, created_at) VALUES (?, ?, ?)');
  const setPeriod = db.prepare('UPDATE cards SET period_start = ? WHERE id = ?');
  const listCodes = db.prepare('SELECT code FROM cards');
  const maxNumber = db.prepare(
    `SELECT MAX(CAST(substr(code, 4) AS INTEGER)) AS n FROM cards WHERE code GLOB 'AL-[0-9][0-9][0-9][0-9]'`
  );

  function evaluate(code, now = new Date()) {
    const promo = promotionService.getRaw();
    const base = {
      code,
      visitsRequired: promo.visits_required,
      periodDays: promo.period_days,
    };
    // Plazo de un periodo que empezaría con la venta de hoy (tarjeta nueva, vencida o con ciclo completado).
    const freshPeriod = {
      visits: 0,
      visitsToFree: promo.visits_required - 1,
      daysLeft: promo.period_days,
      deadline: toLocalDateTime(addDays(now, promo.period_days)),
    };
    const card = findCard.get(code);
    if (!card) return { ...base, state: 'nueva', exists: false, totalVisits: 0, ...freshPeriod };
    // Visitas registradas con la tarjeta desde que se creó, sin contar ventas canceladas.
    const totalVisits = countAllVisits.get(card.id).n;
    if (!card.period_start) {
      // Sin periodo y sin visitas: tarjeta recién entregada que aún no se usa.
      const state = totalVisits === 0 ? 'nueva' : 'reinicio';
      return { ...base, cardId: card.id, state, exists: true, totalVisits, ...freshPeriod };
    }

    const start = parseLocalDateTime(card.period_start);
    const end = addDays(start, promo.period_days);
    if (now >= end) return { ...base, cardId: card.id, state: 'vencida', exists: true, totalVisits, ...freshPeriod };

    const visits = countVisits.get(card.id, card.period_start).n;
    const daysLeft = Math.max(daysBetween(now, end), 0);
    const state = visits >= promo.visits_required - 1 ? 'gratis' : 'vigente';
    return {
      ...base,
      cardId: card.id,
      state,
      exists: true,
      totalVisits,
      visits,
      visitsToFree: Math.max(promo.visits_required - 1 - visits, 0),
      daysLeft,
      periodStart: card.period_start,
      deadline: toLocalDateTime(end),
    };
  }

  return {
    evaluate,

    // Aplica la visita dentro de la transacción de venta. Devuelve los datos a guardar en la venta.
    registerVisit(code, now = new Date()) {
      const status = evaluate(code, now);
      const nowText = toLocalDateTime(now);
      let cardId = status.cardId;
      if (status.state === 'nueva') {
        // Tarjeta entregada con "Dar tarjeta nueva" (ya existe) o tecleada por primera vez.
        if (cardId) setPeriod.run(nowText, cardId);
        else cardId = Number(insertCard.run(code, nowText, nowText).lastInsertRowid);
        return { status, cardId, visitNumber: 1, isFree: false };
      }
      if (status.state === 'vencida' || status.state === 'reinicio') {
        setPeriod.run(nowText, cardId);
        return { status, cardId, visitNumber: 1, isFree: false };
      }
      if (status.state === 'gratis') {
        return { status, cardId, visitNumber: status.visitsRequired, isFree: true };
      }
      return { status, cardId, visitNumber: status.visits + 1, isFree: false };
    },

    completeCycle(cardId) {
      setPeriod.run(null, cardId);
    },

    // Entrega una tarjeta física nueva: reserva el siguiente número libre (AL-0001 … AL-9999).
    // Se registra de inmediato para que otra caja no asigne el mismo número.
    issue(now = new Date()) {
      return transaction(db, () => {
        const used = new Set(listCodes.all().map((r) => r.code.toUpperCase()));
        const max = maxNumber.get().n || 0;
        let n = max + 1;
        if (n > 9999) n = 1;
        let tries = 0;
        while (used.has(`AL-${String(n).padStart(4, '0')}`)) {
          n = n >= 9999 ? 1 : n + 1;
          if (++tries > 9999) throw conflict('Ya no hay números de tarjeta disponibles.');
        }
        const code = `AL-${String(n).padStart(4, '0')}`;
        insertCard.run(code, null, toLocalDateTime(now));
        return evaluate(code, now);
      });
    },
  };
}
