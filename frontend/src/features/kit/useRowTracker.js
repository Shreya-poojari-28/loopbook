import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/hooks.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { useGetRequestProgressQuery, useSaveRequestProgressMutation } from './progressApi.js';
import {
  rowsCleared,
  rowsLoaded,
  rowToggled,
  selectTracked,
  summarise,
  syncFinished,
  trackKey,
} from './trackerSlice.js';

const NO_ROWS = [];

/** Why the API won't take ticks for this request; null when it's worth trying again. */
function lockedReason(error) {
  if (error?.code === 'PROGRESS_CLOSED') return 'closed';
  if (error?.status === 403 || error?.status === 404) return 'unavailable';
  return null;
}

/**
 * Ticked rows for a make kit. Always kept in localStorage; when the kit was opened for one of
 * the crocheter's requests (`requestId`), also saved to that request in the API.
 * - On open, the API's list wins, unless this device has ticks the API never got
 *   (offline): then this device's list is sent.
 * - Taps send { add } / { remove }, so ticks from two devices merge. After a failed save,
 *   the next save sends the whole list ({ set }).
 *
 * `sync`: local | loading | load-failed | saving | saved | failed | closed | unavailable.
 */
export function useRowTracker({ kit, requestId }) {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const remote = Boolean(requestId) && user?.role === 'crocheter';
  const key = trackKey({ requestId: remote ? requestId : null, designId: kit.id });
  const tracked = useAppSelector((state) => selectTracked(state, key));
  const rows = tracked?.rows ?? NO_ROWS;

  const progress = useGetRequestProgressQuery(requestId, { skip: !remote });
  const [save] = useSaveRequestProgressMutation();
  const [saveState, setSaveState] = useState(null); // saving | saved | failed | closed | unavailable
  const pending = useRef(0);
  const needsFullSave = useRef(false);
  const latest = useRef(rows);
  useEffect(() => {
    latest.current = rows;
  }, [rows]);

  const send = useCallback(
    async (body) => {
      const full = needsFullSave.current;
      pending.current += 1;
      setSaveState('saving');
      try {
        await save({ id: requestId, body: full ? { set: latest.current } : body }).unwrap();
        if (full) needsFullSave.current = false;
        pending.current -= 1;
        if (pending.current === 0 && !needsFullSave.current) {
          dispatch(syncFinished({ key }));
          setSaveState('saved');
        }
      } catch (error) {
        pending.current -= 1;
        needsFullSave.current = true;
        setSaveState(lockedReason(error) ?? 'failed');
      }
    },
    [dispatch, key, requestId, save],
  );

  // First answer from the API: take its list, or send ours if the API is behind.
  const started = useRef(false);
  useEffect(() => {
    if (!remote || started.current || !progress.data) return;
    started.current = true;
    if (tracked?.unsynced) {
      // Shows as "saving" until it settles (the rows are still marked unsynced).
      save({ id: requestId, body: { set: latest.current } })
        .unwrap()
        .then(
          () => {
            dispatch(syncFinished({ key }));
            setSaveState('saved');
          },
          (error) => {
            needsFullSave.current = true;
            setSaveState(lockedReason(error) ?? 'failed');
          },
        );
    } else {
      dispatch(rowsLoaded({ key, rows: progress.data.completedRows }));
    }
  }, [remote, progress.data, tracked?.unsynced, save, requestId, dispatch, key]);

  let sync;
  if (!remote) sync = 'local';
  else if (progress.isError) sync = lockedReason(progress.error) ?? 'load-failed';
  else if (!progress.data) sync = 'loading';
  else sync = saveState ?? (tracked?.unsynced ? 'saving' : 'saved');
  const canSave = remote && ['saving', 'saved', 'failed'].includes(sync);

  const toggle = useCallback(
    (row) => {
      const ticking = !latest.current.includes(row);
      dispatch(rowToggled({ key, row, synced: !remote }));
      if (canSave) send(ticking ? { add: [row] } : { remove: [row] });
    },
    [dispatch, key, remote, canSave, send],
  );

  const clear = useCallback(() => {
    dispatch(rowsCleared({ key, synced: !remote }));
    latest.current = [];
    if (canSave) {
      needsFullSave.current = true;
      send({});
    }
  }, [dispatch, key, remote, canSave, send]);

  const retry = useCallback(() => {
    if (sync === 'load-failed') {
      progress.refetch();
      return;
    }
    needsFullSave.current = true;
    send({});
  }, [sync, progress, send]);

  const done = useMemo(() => new Set(rows), [rows]);
  const summary = useMemo(() => summarise(kit.pattern, rows), [kit.pattern, rows]);

  return { done, summary, sync, ready: sync !== 'loading', toggle, clear, retry };
}
