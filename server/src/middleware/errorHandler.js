import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';
import { sendError } from '../utils/apiResponse.js';

export function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    code: 'NOT_FOUND',
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

export function globalErrorHandler(err, _req, res, _next) {
  if (err instanceof AppError) {
    return sendError(res, {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      details: err.details
    });
  }

  if (err?.name === 'ZodError') {
    return sendError(res, {
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Request validation failed',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message
      }))
    });
  }

  if (err?.code === 11000) {
    return sendError(res, {
      statusCode: 409,
      code: 'DUPLICATE_RESOURCE',
      message: 'A record with this unique identifier already exists.'
    });
  }

  // Never log secrets or leak internal error stacks in responses
  if (!env.isProd) {
    console.error('[ERROR]', err.message);
  }

  return sendError(res, {
    statusCode: 500,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected server error occurred.'
  });
}
