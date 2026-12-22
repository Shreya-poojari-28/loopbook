/**
 * Loads YouTube's IFrame Player API (https://www.youtube.com/iframe_api) once, on first use.
 * Resolves with window.YT; rejects if the script is blocked or doesn't answer in time, and
 * the next call tries again.
 */
let loading = null;

export function loadYouTubeApi({ timeout = 10_000 } = {}) {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  loading ??= new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('YouTube player API timed out')), timeout);
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      previous?.();
      resolve(window.YT);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.async = true;
    script.onerror = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error('YouTube player API failed to load'));
    };
    document.head.append(script);
  }).catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}
