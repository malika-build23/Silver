import { AppError } from '../utils/errors.js';

/**
 * Fallback middleware for unmatched routes.
 */
export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route ${req.method} ${req.originalUrl} not found.`, 404));
}

/**
 * Centralized Express error-handling middleware.
 */
export function errorHandler(err, _req, res, _next) {
  // Handle malformed JSON payloads from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON payload.',
    });
  }

  if (err instanceof AppError) {
    const payload = { error: err.message };
    if (err.details !== undefined && process.env.NODE_ENV !== 'production') {
      payload.details = err.details;
    }
    return res.status(err.statusCode).json(payload);
  }

  const statusCode = err?.statusCode || 500;
  const response = {
    error: statusCode >= 500 ? 'Internal server error.' : err?.message || 'Request failed.',
  };

  if (process.env.NODE_ENV !== 'production' && err?.stack) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
}
