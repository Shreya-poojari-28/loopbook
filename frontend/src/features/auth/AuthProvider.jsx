import { useCallback, useMemo, useState } from 'react';
import { AuthContext } from './AuthContext.js';

/*
 * Temporary auth state so the route guards can be built and tested before real sign-in.
 * FE-4 replaces this with authSlice + RTK Query (/auth/refresh on load), keeping the same
 * useAuth() shape: { status: 'loading' | 'signedIn' | 'signedOut', user }.
 * In development, the "Preview as" switch in the footer signs in as a fake user.
 */
const PREVIEW_KEY = 'loopbook:preview-role';

const PREVIEW_USERS = {
  customer: { id: 'preview-customer', name: 'Asha (preview)', role: 'customer' },
  crocheter: { id: 'preview-crocheter', name: 'Meera (preview)', role: 'crocheter' },
  admin: { id: 'preview-admin', name: 'Admin (preview)', role: 'admin' },
};

function readPreviewRole() {
  if (!import.meta.env.DEV) return null;
  try {
    const role = sessionStorage.getItem(PREVIEW_KEY);
    return role in PREVIEW_USERS ? role : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [previewRole, setPreviewRole] = useState(readPreviewRole);

  const previewAs = useCallback((role) => {
    if (!import.meta.env.DEV) return;
    try {
      if (role) sessionStorage.setItem(PREVIEW_KEY, role);
      else sessionStorage.removeItem(PREVIEW_KEY);
    } catch {
      // ignore: preview only lasts until reload
    }
    setPreviewRole(role || null);
  }, []);

  const value = useMemo(() => {
    const user = previewRole ? PREVIEW_USERS[previewRole] : null;
    return {
      status: user ? 'signedIn' : 'signedOut',
      user,
      previewAs,
      signOut: () => previewAs(null),
    };
  }, [previewRole, previewAs]);

  return <AuthContext value={value}>{children}</AuthContext>;
}
