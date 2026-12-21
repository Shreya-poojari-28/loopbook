const ID = /^[A-Za-z0-9_-]{11}$/;

/**
 * Gets the 11-character video id from a YouTube link or a bare id.
 * Handles youtu.be/ID, youtube.com/watch?v=ID, /shorts/ID, /embed/ID, /live/ID
 * and youtube-nocookie.com. Returns null if it isn't a YouTube video.
 */
export function parseYouTubeId(input) {
  if (typeof input !== 'string') return null;
  const value = input.trim();
  if (ID.test(value)) return value;

  let url;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');

  let id = null;
  if (host === 'youtu.be') {
    id = url.pathname.split('/')[1];
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const [, first, second] = url.pathname.split('/');
    id =
      first === 'watch'
        ? url.searchParams.get('v')
        : ['shorts', 'embed', 'live', 'v'].includes(first)
          ? second
          : null;
  }
  return id && ID.test(id) ? id : null;
}

/**
 * Seconds from a number or a timestamp: 134, "134", "2:14", "1:02:14".
 * Returns null for anything else.
 */
export function parseTimestamp(input) {
  if (typeof input === 'number') return Number.isInteger(input) && input >= 0 ? input : null;
  if (typeof input !== 'string') return null;
  const value = input.trim();
  if (/^\d+$/.test(value)) return Number(value);
  const match = value.match(/^(?:(\d+):)?([0-5]?\d):([0-5]\d)$/);
  if (!match) return null;
  const [, h = '0', m, s] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
}
