import { config } from '../config.js';
import { AppError, conflict, unauthorized } from '../lib/errors.js';
import { randomToken, verifyPassword } from '../lib/security.js';
import { toLocalDateTime } from '../lib/dates.js';
import { validate, required, oneOf } from '../lib/validate.js';

export const INVALID_CREDENTIALS = 'Usuario o contraseña incorrectos';
export const DEVICE_BUSY = 'Ya hay una sesión activa en este equipo';
export const wrongRoleMessage = (tab) => `Esta cuenta es de ${tab}. Selecciona la pestaña “${tab}” e inténtalo de nuevo.`;

export function publicUser(user) {
  return {
    id: user.id,
    username: user.username,
    fullName: user.full_name,
    role: user.role,
    shift: user.shift,
  };
}

export function createAuthService(db) {
  const findUser = db.prepare('SELECT * FROM users WHERE username = ? COLLATE NOCASE');
  const activeDeviceSession = db.prepare(
    `SELECT s.token, s.user_id, s.created_at, u.full_name FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.device_id = ? AND s.revoked = 0 AND s.expires_at > ? AND u.active = 1
     ORDER BY s.created_at DESC LIMIT 1`
  );
  const revokeToken = db.prepare('UPDATE sessions SET revoked = 1 WHERE token = ?');
  const revokeUserOnDevice = db.prepare('UPDATE sessions SET revoked = 1 WHERE device_id = ? AND user_id = ?');
  const insertSession = db.prepare(
    'INSERT INTO sessions (token, user_id, device_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)'
  );
  const sessionWithUser = db.prepare(
    `SELECT s.token, s.device_id, u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.revoked = 0 AND s.expires_at > ? AND u.active = 1`
  );

  return {
    login(input, deviceId) {
      const data = validate(input, {
        username: [required('Ingresa tu usuario.')],
        password: [required('Ingresa tu contraseña.')],
        role: [required('Selecciona el tipo de acceso.'), oneOf(['employee', 'admin'], 'Tipo de acceso no válido.')],
      });
      const user = findUser.get(data.username);
      const valid = user && user.active === 1 && verifyPassword(input.password, user.password_hash);
      if (!valid) {
        throw new AppError(401, INVALID_CREDENTIALS);
      }
      if (user.role !== data.role) {
        // La contraseña es correcta: se indica qué pestaña usar en lugar de un error genérico (heurística 9).
        const tab = user.role === 'admin' ? 'Administrador' : 'Empleado';
        throw new AppError(401, wrongRoleMessage(tab), { role: user.role });
      }

      const now = new Date();
      const current = activeDeviceSession.get(deviceId, toLocalDateTime(now));
      if (current && current.user_id !== user.id) {
        // Se dice de quién es la sesión y qué hacer (heurística 9). Solo se llega aquí con la contraseña correcta.
        const since = String(current.created_at).slice(11, 16);
        throw conflict(`${DEVICE_BUSY}: ${current.full_name} (desde las ${since}). Pídele que cierre sesión o usa otro equipo.`);
      }
      // El mismo usuario vuelve a entrar: se reemplaza su sesión anterior.
      revokeUserOnDevice.run(deviceId, user.id);

      const token = randomToken();
      const expires = new Date(now.getTime() + config.sessionHours * 3600 * 1000);
      insertSession.run(token, user.id, deviceId, toLocalDateTime(now), toLocalDateTime(expires));
      return { token, user: publicUser(user), maxAge: config.sessionHours * 3600 };
    },

    logout(token) {
      if (token) revokeToken.run(token);
    },

    authenticate(token) {
      if (!token) return null;
      const row = sessionWithUser.get(token, toLocalDateTime());
      return row || null;
    },

    requireUser(token) {
      const user = this.authenticate(token);
      if (!user) throw unauthorized();
      return user;
    },
  };
}
