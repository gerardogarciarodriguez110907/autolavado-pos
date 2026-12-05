export class AppError extends Error {
  constructor(status, message, details = undefined) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const badRequest = (message, details) => new AppError(400, message, details);
export const unauthorized = (message = 'Tu sesión expiró. Inicia sesión de nuevo.') => new AppError(401, message);
export const forbidden = (message = 'No tienes permiso para realizar esta acción.') => new AppError(403, message);
export const notFound = (message = 'El recurso solicitado no existe.') => new AppError(404, message);
export const conflict = (message, details) => new AppError(409, message, details);
