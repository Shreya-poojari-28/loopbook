/**
 * Turns any failed request into { status, code, message, fields? } so pages can show
 * `error.message` and map `error.fields` onto form inputs.
 */
export const NETWORK_MESSAGE = 'Can’t reach the server. Check your connection and try again.';
const GENERIC_MESSAGE = 'Something went wrong. Please try again.';

export function toApiError(error) {
  if (!error) return null;
  if (error.status === 'FETCH_ERROR') {
    return { status: 0, code: 'NETWORK_ERROR', message: NETWORK_MESSAGE };
  }
  if (error.status === 'TIMEOUT_ERROR') {
    return { status: 0, code: 'TIMEOUT', message: NETWORK_MESSAGE };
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
