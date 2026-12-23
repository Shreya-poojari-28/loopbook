import fs from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/*
 * Runs the real public/sw.js with in-memory stand-ins for the browser's Cache Storage,
 * network and service worker events.
 */
const SOURCE = fs.readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
const ORIGIN = 'https://loop-book.netlify.app';
const KIT_URL = 'https://loopbook-api.onrender.com/api/v1/designs/little-bee/kit';
const INDEX =
  '<script type="module" src="/assets/index-abc123.js"></script><link href="/assets/index-def456.css">';

function fakeCaches() {
  const stores = new Map();
  const keyOf = (req) => (typeof req === 'string' ? new URL(req, ORIGIN).href : req.url);
  const open = async (name) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name);
    return {
      match: async (req) => store.get(keyOf(req))?.clone(),
      put: async (req, res) => void store.set(keyOf(req), res),
      delete: async (req) => store.delete(keyOf(req)),
      addAll: async (urls) => {
        for (const url of urls)
          store.set(keyOf(url), await network(new Request(new URL(url, ORIGIN))));
      },
    };
  };
  let network;
  return {
    stores,
    setNetwork: (fn) => (network = fn),
    api: {
      open,
      keys: async () => [...stores.keys()],
      delete: async (name) => stores.delete(name),
      match: async (req, { cacheName } = {}) => (await open(cacheName)).match(req),
    },
  };
}

let handlers;
let cache;
let net;

const html = (body) =>
  new Response(body, { status: 200, headers: { 'Content-Type': 'text/html' } });
const kitJson = (title) =>
  new Response(JSON.stringify({ success: true, data: { title } }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });

function dispatch(type, request) {
  let response;
  let waiting;
  const event = {
    request,
    respondWith: (p) => (response = p),
    waitUntil: (p) => (waiting = p),
  };
  handlers[type](event);
  return { response, waiting };
}

const get = (url, { mode, ...init } = {}) => {
  const req = new Request(url, init);
  // Only browsers can make navigation requests; pretend.
  if (mode) Object.defineProperty(req, 'mode', { value: mode });
  return dispatch('fetch', req).response;
};

beforeEach(async () => {
  handlers = {};
  cache = fakeCaches();
  net = vi.fn(async (req) => {
    const url = new URL(req.url);
    if (url.pathname === '/') return html(INDEX);
    if (url.pathname.startsWith('/assets/')) return new Response(`file ${url.pathname}`);
    if (url.href === KIT_URL) return kitJson('Little Bee');
    return new Response('ok');
  });
  cache.setNetwork((req) => net(req));
  const self = {
    location: { origin: ORIGIN },
    addEventListener: (type, fn) => (handlers[type] = fn),
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}) },
  };
  new Function('self', 'caches', 'fetch', SOURCE)(self, cache.api, (req) => net(req));
  await dispatch('install').waiting;
  await dispatch('activate').waiting;
});

describe('service worker', () => {
  it('saves the page and the files it loads when installed', () => {
    const shell = cache.stores.get('loopbook-shell-v1');
    expect([...shell.keys()]).toEqual(
      expect.arrayContaining([
        `${ORIGIN}/`,
        `${ORIGIN}/assets/index-abc123.js`,
        `${ORIGIN}/assets/index-def456.css`,
        `${ORIGIN}/manifest.webmanifest`,
      ]),
    );
  });

  it('opens any page offline from the saved shell', async () => {
    net.mockRejectedValue(new TypeError('offline'));
    const res = await get(`${ORIGIN}/designs/little-bee/kit`, { mode: 'navigate' });
    expect(await res.text()).toBe(INDEX);
  });

  it('serves hashed files from the cache without the network', async () => {
    net.mockClear();
    const res = await get(`${ORIGIN}/assets/index-abc123.js`);
    expect(await res.text()).toBe('file /assets/index-abc123.js');
    expect(net).not.toHaveBeenCalled();
  });

  it('saves a make kit when opened and shows it offline', async () => {
    const online = await get(KIT_URL, { headers: { Authorization: 'Bearer t' } });
    expect((await online.json()).data.title).toBe('Little Bee');
    // The request went out with the user's token.
    expect(net.mock.calls.at(-1)[0].headers.get('Authorization')).toBe('Bearer t');

    net.mockRejectedValue(new TypeError('offline'));
    const offline = await get(KIT_URL);
    expect((await offline.json()).data.title).toBe('Little Bee');
  });

  it('tries the network first, so a changed pattern replaces the saved one', async () => {
    await get(KIT_URL);
    net.mockResolvedValueOnce(kitJson('Little Bee, v2'));
    await get(KIT_URL);
    net.mockRejectedValue(new TypeError('offline'));
    expect((await (await get(KIT_URL)).json()).data.title).toBe('Little Bee, v2');
  });

  it('says so when a kit was never opened on this device', async () => {
    net.mockRejectedValue(new TypeError('offline'));
    const res = await get(KIT_URL);
    expect(res.status).toBe(503);
    expect((await res.json()).error.code).toBe('OFFLINE');
  });

  it('forgets a kit that is gone or no longer allowed', async () => {
    await get(KIT_URL);
    net.mockResolvedValueOnce(new Response('{}', { status: 403 }));
    await get(KIT_URL);
    net.mockRejectedValue(new TypeError('offline'));
    expect((await get(KIT_URL)).status).toBe(503);
  });

  it('leaves other requests alone', () => {
    expect(get('https://loopbook-api.onrender.com/api/v1/requests/inbox')).toBeUndefined();
    expect(get(KIT_URL, { method: 'POST', body: '{}' })).toBeUndefined();
    expect(get('https://res.cloudinary.com/x/image.png')).toBeUndefined();
  });

  it('removes old versions of the shell on activate, but keeps saved kits', async () => {
    await get(KIT_URL);
    cache.stores.set('loopbook-shell-v0', new Map());
    await dispatch('activate').waiting;
    expect(cache.stores.has('loopbook-shell-v0')).toBe(false);
    expect(cache.stores.has('loopbook-kits')).toBe(true);
  });
});
