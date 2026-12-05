import { validate, required, integerBetween } from '../lib/validate.js';
import { toLocalDateTime } from '../lib/dates.js';

export function serializePromotion(row) {
  return {
    visitsRequired: row.visits_required,
    periodDays: row.period_days,
    active: row.active === 1,
    updatedAt: row.updated_at,
  };
}

export function createPromotionService(db) {
  const get = db.prepare('SELECT * FROM promotion WHERE id = 1');
  const update = db.prepare('UPDATE promotion SET visits_required = ?, period_days = ?, updated_at = ? WHERE id = 1');
  const activeCards = db.prepare('SELECT COUNT(*) AS n FROM cards WHERE period_start IS NOT NULL');

  return {
    getRaw() {
      return get.get();
    },
    get() {
      // activeCards: tarjetas con un ciclo en curso que se verían afectadas por un cambio (heurística 5).
      return { ...serializePromotion(get.get()), activeCards: activeCards.get().n };
    },
    update(input) {
      const data = validate(input, {
        visitsRequired: [
          required('Indica el número de visitas requeridas.'),
          integerBetween(2, 20, 'Las visitas requeridas deben estar entre 2 y 20.'),
        ],
        periodDays: [
          required('Indica el periodo en días.'),
          integerBetween(1, 365, 'El periodo debe estar entre 1 y 365 días.'),
        ],
      });
      update.run(Number(data.visitsRequired), Number(data.periodDays), toLocalDateTime());
      return this.get();
    },
  };
}
