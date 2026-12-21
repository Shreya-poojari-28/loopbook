import { useCallback } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks.js';
import { selectThemePreference, themePreferenceChanged } from '@/app/uiSlice.js';
import { resolveTheme } from './theme.js';

/** `{ preference, theme, setPreference }`; preference is 'system' | 'light' | 'dark'. */
export function useTheme() {
  const preference = useAppSelector(selectThemePreference);
  const dispatch = useAppDispatch();
  const setPreference = useCallback((next) => dispatch(themePreferenceChanged(next)), [dispatch]);
  return { preference, theme: resolveTheme(preference), setPreference };
}
