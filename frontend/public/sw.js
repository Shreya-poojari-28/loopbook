/*
 * Loopbook service worker (production builds only; registered in src/app/offline.js).
 * - The app opens offline: the page shell and the hashed files under /assets are cached.
 * - Make kits open offline: each kit the user opens is saved, and the network is tried
 *   first so a changed pattern shows up when there is a connection.
 * The page deletes the saved kits when the user signs out (KITS below, same name there).
 */
const SHELL = 'loopbook-shell-v1';
const KITS = 'loopbook-kits';
const SHELL_FILES = ['/', '/favicon.svg', '/manifest.webmanifest', '/icons/icon-192.png'];
const KIT_PATH = /\/api\/v1\/designs\/[^/]+\/kit$/;

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

const NOT_SAVED = () =>
  json(503, {
    success: false,
    error: {
      code: 'OFFLINE',
      message:
        'Can’t reach the server, and this make kit isn’t saved on this device yet. Make kits you’ve opened before work offline.',
    },
  });

/** The JavaScript and CSS that index.html loads, so the first offline visit has them. */
async function shellAssets(cache) {
  const page = await cache.match('/');
  if (!page) return [];
  const html = await page.clone().text();
  return [...new Set(html.match(/\/assets\/[^"'\s)]+/g) ?? [])];
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await cache.addAll(SHELL_FILES);
      await cache.addAll(await shellAssets(cache));
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((n) => n.startsWith('loopbook-shell-') && n !== SHELL)
          .map((n) => caches.delete(n)),
      );
      await self.clients.claim();
    })(),
  );
});

/** Pages: the network first; offline, the saved shell (React Router draws the page). */
async function page(request) {
  try {
    const res = await fetch(request);
    if (res.ok && res.headers.get('Content-Type')?.includes('text/html')) {
      const cache = await caches.open(SHELL);
      await cache.put('/', res.clone());
    }
    return res;
  } catch {
    return (await caches.match('/', { cacheName: SHELL })) ?? Response.error();
  }
}

/** Hashed files never change, so a saved copy is always right. */
async function cacheFirst(request) {
  const saved = await caches.match(request, { cacheName: SHELL });
  if (saved) return saved;
  const res = await fetch(request);
  if (res.ok) {
    const cache = await caches.open(SHELL);
    await cache.put(request, res.clone());
  }
  return res;
}

/** Make kits: the network first, saving each answer; offline, the saved copy. */
async function kit(request) {
  const key = request.url;
  const cache = await caches.open(KITS);
  try {
    const res = await fetch(request);
    if (res.ok) await cache.put(key, res.clone());
    // Gone or no longer allowed: don't keep showing it offline.
    else if ([401, 403, 404].includes(res.status)) await cache.delete(key);
    return res;
  } catch {
    return (await cache.match(key, { ignoreVary: true })) ?? NOT_SAVED();
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (request.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(page(request));
  } else if (
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/assets/') || SHELL_FILES.includes(url.pathname))
  ) {
    event.respondWith(cacheFirst(request));
  } else if (KIT_PATH.test(url.pathname)) {
    event.respondWith(kit(request));
  }
});
