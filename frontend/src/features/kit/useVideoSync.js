import { useCallback, useEffect, useRef, useState } from 'react';
import { loadYouTubeApi } from './youtubeApi.js';

const PLAYING = 1;
const POLL_MS = 1000;
const READY_TIMEOUT_MS = 8000;

/** Last item whose start (seconds) is at or before `time`; -1 if none. */
export function indexAt(starts, time) {
  if (time == null) return -1;
  let found = -1;
  starts.forEach((start, i) => {
    if (start != null && start <= time && (found < 0 || start >= starts[found])) found = i;
  });
  return found;
}

/**
 * Controls the make kit's YouTube player from the page: `seek(seconds)` jumps there and plays.
 * The IFrame Player API is loaded on the first seek (not on page load, to keep YouTube's
 * script away until it's needed). If it can't load, the iframe is reloaded at that time
 * instead (`start`). While the video plays, `time` follows it so chapters and sections can
 * show where it is.
 */
export function useVideoSync() {
  const iframeRef = useRef(null);
  const player = useRef(null); // Promise of a ready YT.Player
  const poll = useRef(null);
  const [time, setTime] = useState(null);
  const [start, setStart] = useState(null); // fallback: reload the iframe here

  const stopPolling = () => {
    clearInterval(poll.current);
    poll.current = null;
  };
  useEffect(() => stopPolling, []);

  const getPlayer = useCallback(() => {
    player.current ??= loadYouTubeApi().then(
      (YT) =>
        new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('Player not ready')), READY_TIMEOUT_MS);
          const read = (p) => setTime(Math.floor(p.getCurrentTime?.() ?? 0));
          new YT.Player(iframeRef.current, {
            events: {
              onReady: (event) => {
                clearTimeout(timer);
                resolve(event.target);
              },
              onStateChange: (event) => {
                stopPolling();
                read(event.target);
                if (event.data === PLAYING) {
                  poll.current = setInterval(() => read(event.target), POLL_MS);
                }
              },
            },
          });
        }),
    );
    player.current.catch(() => {
      player.current = null;
    });
    return player.current;
  }, []);

  const seek = useCallback(
    async (seconds) => {
      setTime(seconds);
      try {
        const p = await getPlayer();
        p.seekTo(seconds, true);
        p.playVideo();
      } catch {
        setStart(seconds);
      }
    },
    [getPlayer],
  );

  const reveal = useCallback(() => {
    iframeRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, []);

  // A callback ref, so the hook's result holds no ref objects (safe to read while rendering).
  const attach = useCallback((element) => {
    iframeRef.current = element;
  }, []);

  return { attach, time, start, seek, reveal };
}
