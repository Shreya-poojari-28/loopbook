import { use } from 'react';
import { ThemeContext } from './ThemeContext.js';

/** `{ preference, theme, setPreference }`; preference is 'system' | 'light' | 'dark'. */
export function useTheme() {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
