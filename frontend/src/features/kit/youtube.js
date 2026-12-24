/**
 * Privacy-enhanced embed (no YouTube cookies until the viewer presses play).
 * `start` and `end` in seconds; `autoplay` only after the viewer picked a chapter. `origin` turns on
 * the IFrame Player API for this page's origin (seeking without reloading).
 */
export function embedUrl(youtubeId, { start = 0, end, autoplay = false, origin } = {}) {
  const params = new URLSearchParams({ rel: '0', modestbranding: '1' });
  if (origin) {
    params.set('enablejsapi', '1');
    params.set('origin', origin);
  }
  if (start > 0) params.set('start', String(Math.floor(start)));
  if (end) params.set('end', String(Math.ceil(end)));
  if (autoplay) params.set('autoplay', '1');
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?${params}`;
}
