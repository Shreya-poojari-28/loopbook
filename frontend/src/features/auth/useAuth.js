import { use } from 'react';
import { AuthContext } from './AuthContext.js';

/** `{ status: 'loading' | 'signedIn' | 'signedOut', user, signOut }`. */
export function useAuth() {
  const ctx = use(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
