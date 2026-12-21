import { createSlice } from '@reduxjs/toolkit';
import { readPreference, THEME_PREFERENCES } from '@/theme/theme.js';

/*
 * App-wide UI state. Toasts stay in <ToastProvider> (they need timers, not global state);
 * modals are local to the component that opens them.
 */
const uiSlice = createSlice({
  name: 'ui',
  initialState: () => ({ themePreference: readPreference() }),
  reducers: {
    themePreferenceChanged(state, { payload }) {
      if (THEME_PREFERENCES.includes(payload)) state.themePreference = payload;
    },
  },
});

export const { themePreferenceChanged } = uiSlice.actions;
export default uiSlice.reducer;

export const selectThemePreference = (state) => state.ui.themePreference;
