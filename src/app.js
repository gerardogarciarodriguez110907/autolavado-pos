import http from 'node:http';
import path from 'node:path';
import { config } from './config.js';
import { openDatabase } from './db/database.js';
import { AppError } from './lib/errors.js';
import { parseCookies, readJsonBody, safeJoin, sendFile, sendJson, serializeCookie } from './lib/http.js';
import { randomToken } from './lib/security.js';
import { createAuthService } from './services/authService.js';
import { createPackageService } from './services/packageService.js';
import { createPromotionService } from './services/promotionService.js';
import { createCardService, normalizeCardCode } from './services/cardService.js';
import { createSaleService } from './services/saleService.js';
import { createCancellationService } from './services/cancellationService.js';
import { createReportService } from './services/reportService.js';
import { createEmployeeService } from './services/employeeService.js';
import { createApiRouter } from './routes/api.js';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Content-Security-Policy':
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; object-src 'none'; frame-ancestors 'none'",
};

export function createServices(db) {
  const promotion = createPromotionService(db);
  const packages = createPackageService(db);
  const cards = createCardService(db, promotion);
  const sales = createSaleService(db, { packageService: packages, cardService: cards });
  return {
    auth: createAuthService(db),
    packages,
    promotion,
    cards,
    cardUtils: { normalizeCardCode },
    sales,
    cancellations: createCancellationService(db, { saleService: sales }),
    reports: createReportService(db),
    employees: createEmployeeService(db),
  };
}

export function createApp({ dbFile = config.dbFile, logger = console } = {}) {
  const db = openDatabase(dbFile);
  const services = createServices(db);
  const router = createApiRouter(services);

  async function handleApi(req, res, url) {
    const cookies = parseCookies(req.headers.cookie);
    const setCookies = [];
    let deviceId = cookies.al_device;
    if (!deviceId || !/^[a-f0-9]{32}$/.test(deviceId)) {
      deviceId = randomToken(16);
      setCookies.push(serializeCookie('al_device', deviceId, { maxAge: 60 * 60 * 24 * 365 * 5 }));
    }
    const headers = () => (setCookies.length ? { 'Set-Cookie': setCookies } : {});

    try {
      // Protección CSRF básica: si el navegador envía Origin debe coincidir con el host.
      if (req.method !== 'GET' && req.headers.origin) {
        const origin = new URL(req.headers.origin);
        if (origin.host !== req.headers.host) throw new AppError(403, 'Origen de la solicitud no permitido.');
      }
      const match = router.match(req.method, url.pathname);
      if (!match) throw new AppError(404, 'Ruta no encontrada.');
      if (match.methodNotAllowed) throw new AppError(405, 'Método no permitido.');

      const handlers = [...match.route.handlers];
      const options = typeof handlers[0] === 'object' ? handlers.shift() : {};
      const ctx = {
        req,
        res,
        params: match.params,
        query: url.searchParams,
        cookies,
        deviceId,
        body: await readJsonBody(req, config.maxJsonBytes),
        user: options.public ? null : services.auth.requireUser(cookies.al_session),
        setCookie: (name, value, opts) => setCookies.push(serializeCookie(name, value, opts)),
      };
      let result;
      for (const handler of handlers) result = await handler(ctx);
      if (res.headersSent) return;
      sendJson(res, options.status || 200, result ?? { ok: true }, headers());
    } catch (err) {
      if (err instanceof AppError) {
        if (err.status === 401 && cookies.al_session) setCookies.push(serializeCookie('al_session', '', { maxAge: 0 }));
        sendJson(res, err.status, { error: err.message, fields: err.details }, headers());
      } else {
        logger.error('[error]', err);
        sendJson(res, 500, { error: 'Ocurrió un error inesperado. Intenta de nuevo.' }, headers());
      }
    }
  }

  const server = http.createServer((req, res) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (url.pathname.startsWith('/api/')) {
      handleApi(req, res, url);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      res.end();
      return;
    }
    if (url.pathname.startsWith('/uploads/')) {
      const file = safeJoin(config.uploadsDir, url.pathname.slice('/uploads/'.length));
      if (!file) return sendJson(res, 400, { error: 'Ruta no válida.' });
      return sendFile(res, file, { cache: 'public, max-age=86400' });
    }
    const target = url.pathname === '/' ? '/index.html' : url.pathname;
    const file = safeJoin(config.publicDir, target);
    if (!file) return sendJson(res, 400, { error: 'Ruta no válida.' });
    // Cualquier ruta desconocida sin extensión regresa la SPA.
    if (!path.extname(file)) return sendFile(res, path.join(config.publicDir, 'index.html'));
    return sendFile(res, file);
  });

  return { server, db, services };
}
