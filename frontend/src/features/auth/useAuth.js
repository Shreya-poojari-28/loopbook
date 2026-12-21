import { useCallback } from 'react';
import { useAppSelector } from '@/app/hooks.js';
import { useLogoutMutation } from './authApi.js';
import { selectAuth } from './authSlice.js';

/** `{ status: 'loading' | 'signedIn' | 'signedOut', user, preview, signOut }`. */
export function useAuth() {
  const { status, user, preview } = useAppSelector(selectAuth);
  const [logout] = useLogoutMutation();
  const signOut = useCallback(() => logout(), [logout]);
  return { status, user, preview, signOut };
}
