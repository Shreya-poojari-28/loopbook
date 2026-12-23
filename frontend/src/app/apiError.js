/**
 * Turns any failed request into { status, code, message, fields? } so pages can show
 * `error.message` and map `error.fields` onto form inputs.
 */
export const NETWORK_MESSAGE =
  'Can’t reach the server. It may still be waking up, or your connection dropped. Try again in a moment.';
export const WAKING_MESSAGE =
  'The server is still waking up. It can take up to a minute: try again in a moment.';
const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

export function toApiError(error) {
  if (!error) return null;
  if (error.status === 'FETCH_ERROR') {
    return { status: 0, code: 'NETWORK_ERROR', message: NETWORK_MESSAGE };
  }
  if (error.status === 'TIMEOUT_ERROR') {
    return { status: 0, code: 'TIMEOUT', message: NETWORK_MESSAGE };
  }
  // The free server's gateway answers 502–504 while it starts (often as an HTML page).
  const status = error.status === 'PARSING_ERROR' ? error.originalStatus : error.status;
  if ([502, 503, 504].includes(status) && !error.data?.error) {
    return { status, code: 'SERVER_WAKING', message: WAKING_MESSAGE };
  }
  if (error.status === 'PARSING_ERROR') {
    return { status: error.originalStatus, code: 'BAD_RESPONSE', message: GENERIC_MESSAGE };
  }
  const body = error.data?.error;
  return {
    status: error.status,
    code: body?.code ?? 'UNKNOWN_ERROR',
    message: body?.message ?? GENERIC_MESSAGE,
    ...(body?.fields ? { fields: body.fields } : {}),
  };
}
