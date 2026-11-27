export function sendSuccess(res, { statusCode = 200, message, data = null, meta = undefined } = {}) {
  const payload = { success: true };
  if (message) payload.message = message;
  payload.data = data;
  if (meta !== undefined) payload.meta = meta;
  return res.status(statusCode).json(payload);
}

export function sendError(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'Something went wrong', details = undefined } = {}) {
  const payload = {
    success: false,
    error: {
      code,
      message
    }
  };
  if (details !== undefined) {
    payload.error.details = details;
  }
  return res.status(statusCode).json(payload);
}
