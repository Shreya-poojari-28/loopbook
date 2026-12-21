/**
 * Build-time settings from Vite (`VITE_*` variables in .env or the Netlify settings).
 * Fails loudly at start-up instead of sending requests to "undefined/...".
 */
function readApiUrl() {
  const raw = import.meta.env.VITE_API_URL;
  if (!raw) {
    throw new Error('VITE_API_URL is not set. Copy frontend/.env.example to frontend/.env.');
  }
  try {
    return new URL(raw).href.replace(/\/+$/, '');
  } catch {
    throw new Error(`VITE_API_URL is not a valid URL: ${raw}`);
  }
}

export const API_URL = readApiUrl();
