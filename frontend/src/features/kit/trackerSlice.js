import { createSlice } from '@reduxjs/toolkit';

/**
 * Ticked rows per make kit, kept in localStorage so they survive reloads and going offline.
 * Keyed by "request:<id>" when the kit was opened for an order (also saved to the API), else
 * "design:<id>" (this device only). `unsynced` means the API hasn't got the latest ticks yet.
 */
export const STORAGE_KEY = 'loopbook:tracker';

/** "Head-R1": section title + row label, the same key the API stores. */
export const rowKey = (section, row) => `${section.title}-${row.label}`;

export const trackKey = ({ requestId, designId }) =>
  requestId ? `request:${requestId}` : `design:${designId}`;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};
  } catch {
    return {};
  }
}

/** Writes the tracker to localStorage; quietly does nothing when storage is full or blocked. */
export function saveTracker(byKey) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(byKey));
  } catch {
    // Private mode or full storage: ticks still work for this visit.
  }
}

const entry = (state, key) => (state.byKey[key] ??= { rows: [], unsynced: false });

const trackerSlice = createSlice({
  name: 'tracker',
  // A function, so every new store (and every test) reads localStorage again.
  initialState: () => ({ byKey: load() }),
  reducers: {
    rowToggled(state, { payload: { key, row, synced } }) {
      const e = entry(state, key);
      e.rows = e.rows.includes(row) ? e.rows.filter((r) => r !== row) : [...e.rows, row];
      if (!synced) e.unsynced = true;
    },
    rowsCleared(state, { payload: { key, synced } }) {
      const e = entry(state, key);
      e.rows = [];
      if (!synced) e.unsynced = true;
    },
    /** The API's list replaces ours (it has everything we sent). */
    rowsLoaded(state, { payload: { key, rows } }) {
      state.byKey[key] = { rows, unsynced: false };
    },
    syncFinished(state, { payload: { key } }) {
      entry(state, key).unsynced = false;
    },
  },
});

export const { rowToggled, rowsCleared, rowsLoaded, syncFinished } = trackerSlice.actions;
export const selectTracked = (state, key) => state.tracker.byKey[key];
export default trackerSlice.reducer;

/** Done / total overall and per section, ignoring ticks for rows no longer in the pattern. */
export function summarise(pattern, rows) {
  const done = new Set(rows);
  const sections = (pattern?.sections ?? []).map((section) => {
    const keys = section.rows.map((row) => rowKey(section, row));
    return {
      title: section.title,
      done: keys.filter((k) => done.has(k)).length,
      total: keys.length,
    };
  });
  const total = sections.reduce((n, s) => n + s.total, 0);
  const finished = sections.reduce((n, s) => n + s.done, 0);
  return {
    done: finished,
    total,
    percent: total ? Math.round((finished / total) * 100) : 0,
    sections,
  };
}
