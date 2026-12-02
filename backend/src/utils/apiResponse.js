export function sendSuccess(
  res,
  { statusCode = 200, message = 'Success', data = null, meta } = {}
) {
  const payload = {
    success: true,
    message,
    data,
  };

  if (meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
}

export function sendError(
  res,
  { statusCode = 500, message = 'Internal server error', errors } = {}
) {
  const payload = {
    success: false,
    message,
  };

  if (errors !== undefined) {
    payload.errors = errors;
  }

  return res.status(statusCode).json(payload);
}
