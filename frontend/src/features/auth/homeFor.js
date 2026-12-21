/** Where each role lands after signing in when there's no page to go back to. */
export function homeFor(role) {
  if (role === 'crocheter') return '/inbox';
  if (role === 'admin') return '/admin';
  return '/designs';
}
