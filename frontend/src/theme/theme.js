/**
 * Theme preference: 'system' (follow the device), 'light' or 'dark'.
 * The preference is saved in localStorage; <html data-theme> always holds the theme in use.
 * index.html runs the same logic inline before the first paint, so there's no flash.
 */
export const THEME_KEY = 'loopbook:theme';
export const THEME_PREFERENCES = ['system', 'light', 'dark'];

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');

export function readPreference() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return THEME_PREFERENCES.includes(saved) ? saved : 'system';
  } catch {
    return 'system';
  }
}

export function savePreference(preference) {
  try {
    if (preference === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, preference);
  } catch {
    // Private mode or storage full: the choice lasts until the tab closes.
  }
}

export function resolveTheme(preference) {
  if (preference === 'light' || preference === 'dark') return preference;
  return darkQuery().matches ? 'dark' : 'light';
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

/** Calls `onChange` when the device switches between light and dark. Returns an unsubscribe. */
export function watchSystemTheme(onChange) {
  const query = darkQuery();
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
