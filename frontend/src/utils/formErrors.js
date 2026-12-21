/**
 * Puts an API error onto a React Hook Form form: field messages go under their inputs
 * (for fields the form has), and the rest becomes one message for the top of the form.
 * Returns that message, or null when every problem was shown on a field.
 */
export function applyApiError(error, setError, fieldNames, messages = {}) {
  if (!error) return null;
  const custom = messages[error.code];
  if (typeof custom === 'function') return custom(error, setError);
  if (custom) return custom;

  let shownOnField = false;
  for (const [field, message] of Object.entries(error.fields ?? {})) {
    if (fieldNames.includes(field)) {
      setError(field, { type: 'server', message: sentence(message) });
      shownOnField = true;
    }
  }
  return shownOnField ? null : error.message;
}

// The API sometimes sends a fragment like "is already registered".
function sentence(message) {
  const text = String(message ?? '').trim();
  return text ? text[0].toUpperCase() + text.slice(1) : 'Check this field';
}
