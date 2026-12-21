/**
 * Sends the standard success shape: { success: true, data, meta? }.
 * `meta` is for things like pagination: { page, limit, total, pages }.
 */
export function ok(res, data, { status = 200, meta } = {}) {
  const body = { success: true, data };
  if (meta !== undefined) body.meta = meta;
  return res.status(status).json(body);
}

export function created(res, data, options = {}) {
  return ok(res, data, { ...options, status: 201 });
}
