import { useEffect, useState } from 'react';
import { useAppSelector } from '@/app/hooks.js';
import { selectThemePreference } from '@/app/uiSlice.js';
import { applyTheme, resolveTheme, watchSystemTheme } from './theme.js';

/** Keeps <html data-theme> in step with the saved preference and the device setting. */
export function ThemeSync() {
  const preference = useAppSelector(selectThemePreference);
  const [, rerender] = useState(0);

  useEffect(() => {
    if (preference !== 'system') return undefined;
    return watchSystemTheme(() => rerender((n) => n + 1));
  }, [preference]);

  const theme = resolveTheme(preference);
  useEffect(() => applyTheme(theme), [theme]);
  return null;
}
