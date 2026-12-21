import { useCallback, useEffect, useMemo, useState } from 'react';
import { ThemeContext } from './ThemeContext.js';
import {
  applyTheme,
  readPreference,
  resolveTheme,
  savePreference,
  watchSystemTheme,
} from './theme.js';

export function ThemeProvider({ children }) {
  const [preference, setPreferenceState] = useState(readPreference);
  const [, rerender] = useState(0);

  // Re-resolve when the device theme changes while following the system.
  useEffect(() => {
    if (preference !== 'system') return undefined;
    return watchSystemTheme(() => rerender((n) => n + 1));
  }, [preference]);

  // Read on every render, so a device theme change (which re-renders) is picked up.
  const theme = resolveTheme(preference);

  useEffect(() => applyTheme(theme), [theme]);

  const setPreference = useCallback((next) => {
    savePreference(next);
    setPreferenceState(next);
  }, []);

  const value = useMemo(
    () => ({ preference, theme, setPreference }),
    [preference, theme, setPreference],
  );
  return <ThemeContext value={value}>{children}</ThemeContext>;
}
