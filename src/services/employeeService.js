import { conflict, notFound } from '../lib/errors.js';
import { hashPassword } from '../lib/security.js';
import { toLocalDateTime } from '../lib/dates.js';
import { validate, required, maxLength, minLength, pattern, oneOf, dateKey } from '../lib/validate.js';

export function serializeEmployee(row) {
  return {
    id: row.id,
    username: row.username,
    fullName: row.full_name,
    phone: row.phone,
    hireDate: row.hire_date,
    shift: row.shift,
  };
}

const profileRules = {
  fullName: [required('Escribe el nombre completo.'), maxLength(80, 'El nombre admite máximo 80 caracteres.')],
  phone: [required('Escribe el teléfono.'), pattern(/^\d{10}$/, 'El teléfono debe tener 10 dígitos.')],
  hireDate: [required('Indica la fecha de ingreso.'), dateKey('Ingresa una fecha de ingreso válida.')],
  shift: [required('Selecciona el turno.'), oneOf(['Matutino', 'Vespertino'], 'Selecciona un turno válido.')],
};

export function createEmployeeService(db) {
  const list = db.prepare(`SELECT * FROM users WHERE role = 'employee' AND active = 1 ORDER BY hire_date, id`);
  const getById = db.prepare(`SELECT * FROM users WHERE id = ? AND role = 'employee' AND active = 1`);
  const findUsername = db.prepare('SELECT id FROM users WHERE username = ? COLLATE NOCASE');
  const insert = db.prepare(
    `INSERT INTO users (username, password_hash, full_name, role, phone, hire_date, shift, created_at)
     VALUES (?, ?, ?, 'employee', ?, ?, ?, ?)`
  );
  const update = db.prepare('UPDATE users SET full_name = ?, phone = ?, hire_date = ?, shift = ? WHERE id = ?');
  const updatePassword = db.prepare('UPDATE users SET password_hash = ? WHERE id = ?');
  const deactivate = db.prepare('UPDATE users SET active = 0 WHERE id = ?');
  const revokeSessions = db.prepare('UPDATE sessions SET revoked = 1 WHERE user_id = ?');

  function normalizePhone(input) {
    return { ...input, phone: String(input?.phone ?? '').replace(/\D/g, '') };
  }

  function requireEmployee(id) {
    const row = getById.get(Number(id));
    if (!row) throw notFound('El empleado no existe o fue dado de baja.');
    return row;
  }

  return {
    list() {
      return list.all().map(serializeEmployee);
    },
    get(id) {
      return serializeEmployee(requireEmployee(id));
    },
    create(input) {
      const data = validate(normalizePhone(input), {
        username: [
          required('Escribe el usuario.'),
          pattern(/^[a-zA-Z0-9._-]{3,30}$/, 'Usa de 3 a 30 caracteres: letras, números, punto, guion o guion bajo.'),
        ],
        password: [required('Escribe una contraseña.'), minLength(8, 'La contraseña debe tener al menos 8 caracteres.'), maxLength(72)],
        ...profileRules,
      });
      if (findUsername.get(data.username)) {
        throw conflict('Revisa los campos marcados.', { username: 'Ese usuario ya está registrado.' });
      }
      const result = insert.run(
        data.username.toLowerCase(),
        hashPassword(String(input.password)),
        data.fullName,
        data.phone,
        data.hireDate,
        data.shift,
        toLocalDateTime()
      );
      return this.get(result.lastInsertRowid);
    },
    update(id, input) {
      const current = requireEmployee(id);
      const data = validate(normalizePhone(input), {
        ...profileRules,
        password: [minLength(8, 'La contraseña debe tener al menos 8 caracteres.'), maxLength(72)],
      });
      update.run(data.fullName, data.phone, data.hireDate, data.shift, current.id);
      if (input.password) {
        updatePassword.run(hashPassword(String(input.password)), current.id);
        revokeSessions.run(current.id);
      }
      return this.get(current.id);
    },
    remove(id) {
      const current = requireEmployee(id);
      deactivate.run(current.id);
      revokeSessions.run(current.id);
      return { id: current.id };
    },
  };
}
