/**
 * The page to return to after signing in, from `?next=`. Only same-site paths are allowed,
 * so a crafted link can't send people to another site ("//evil.com", "https://…").
 */
export function safeNext(value, fallback = '/') {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) {
    return fallback;
  }
  if (value.startsWith('/\\') || /[\r\n]/.test(value)) return fallback;
  return value;
}

/** `/login?next=…` for the current location. */
export function loginPath(location) {
  const next = `${location.pathname}${location.search}${location.hash}`;
  return next === '/' ? '/login' : `/login?next=${encodeURIComponent(next)}`;
}
