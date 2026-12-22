import { describe, expect, it } from 'vitest';
import reducer, {
  rowsCleared,
  rowsLoaded,
  rowToggled,
  summarise,
  syncFinished,
  trackKey,
} from './trackerSlice.js';

const PATTERN = {
  sections: [
    { title: 'Head', rows: [{ label: 'R1' }, { label: 'R2' }] },
    { title: 'Ears', rows: [{ label: 'R1' }] },
    { title: 'Empty', rows: [] },
  ],
};

describe('tracker slice', () => {
  it('ticks, unticks and tracks what the API hasn’t got yet', () => {
    const key = trackKey({ requestId: 'r1', designId: 'd1' });
    expect(key).toBe('request:r1');
    expect(trackKey({ designId: 'd1' })).toBe('design:d1');

    let state = reducer({ byKey: {} }, rowToggled({ key, row: 'Head-R1' }));
    expect(state.byKey[key]).toEqual({ rows: ['Head-R1'], unsynced: true });
    state = reducer(state, syncFinished({ key }));
    state = reducer(state, rowToggled({ key, row: 'Head-R1', synced: true }));
    expect(state.byKey[key]).toEqual({ rows: [], unsynced: false });

    state = reducer(state, rowsLoaded({ key, rows: ['Ears-R1'] }));
    expect(state.byKey[key]).toEqual({ rows: ['Ears-R1'], unsynced: false });
    state = reducer(state, rowsCleared({ key }));
    expect(state.byKey[key]).toEqual({ rows: [], unsynced: true });
  });

  it('counts done rows overall and per section, ignoring rows no longer in the pattern', () => {
    expect(summarise(PATTERN, ['Head-R2', 'Ears-R1', 'Tail-R1'])).toEqual({
      done: 2,
      total: 3,
      percent: 67,
      sections: [
        { title: 'Head', done: 1, total: 2 },
        { title: 'Ears', done: 1, total: 1 },
        { title: 'Empty', done: 0, total: 0 },
      ],
    });
    expect(summarise({ sections: [] }, []).percent).toBe(0);
  });
});
