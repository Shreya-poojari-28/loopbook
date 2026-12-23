// @vitest-environment jsdom
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { credentialsReceived, signedOut } from '@/features/auth/authSlice.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { rememberOfflineUser, savedOfflineUser, watchConnection } from './offline.js';
import { restoreSession } from './session.js';
import { makeStore } from './store.js';

const MEERA = { id: 'u1', name: 'Meera', email: 'meera@example.com', role: 'crocheter' };
const KIT = {
  id: 'd1',
  title: 'Little Bee',
  slug: 'little-bee',
  difficulty: 'easy',
  terminology: 'US',
  materials: [],
  credit: null,
  cover: null,
  original: null,
  video: null,
  pattern: {
    abbreviations: [],
    sections: [{ title: 'Body', rows: [{ label: 'R1', text: '6 sc in MR' }] }],
  },
};

let cachesDelete;
let fetchMock;
let online;

const setOnline = (value) => {
  online = value;
  window.dispatchEvent(new Event(value ? 'online' : 'offline'));
};

beforeEach(() => {
  online = true;
  vi.spyOn(navigator, 'onLine', 'get').mockImplementation(() => online);
  cachesDelete = vi.fn(async () => true);
  vi.stubGlobal('caches', { delete: cachesDelete });
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => vi.unstubAllGlobals());

describe('remembering who can open saved kits', () => {
  it('keeps only the id, name and role of a crocheter, never the token or email', () => {
    const store = makeStore();
    store.dispatch(credentialsReceived({ user: MEERA, accessToken: 'secret' }));
    expect(JSON.parse(localStorage.getItem('loopbook:offline-user'))).toEqual({
      id: 'u1',
      name: 'Meera',
      role: 'crocheter',
    });
  });

  it('never keeps admins or customers', () => {
    rememberOfflineUser({ id: 'a1', name: 'Admin', role: 'admin' });
    rememberOfflineUser({ id: 'c1', name: 'Asha', role: 'customer' });
    expect(savedOfflineUser()).toBeNull();
  });

  it('deletes the saved kits on sign-out, and when another account signs in', () => {
    const store = makeStore();
    store.dispatch(credentialsReceived({ user: MEERA, accessToken: 't' }));
    store.dispatch(credentialsReceived({ user: MEERA, accessToken: 't2' }));
    expect(cachesDelete).not.toHaveBeenCalled();

    store.dispatch(credentialsReceived({ user: { ...MEERA, id: 'u2' }, accessToken: 't' }));
    expect(cachesDelete).toHaveBeenCalledWith('loopbook-kits');

    store.dispatch(signedOut());
    expect(cachesDelete).toHaveBeenCalledTimes(2);
    expect(savedOfflineUser()).toBeNull();
  });
});

describe('starting without a connection', () => {
  beforeEach(() => {
    localStorage.setItem('loopbook:has-session', '1');
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    online = false;
  });

  it('opens as the last crocheter on this device, without a token', async () => {
    rememberOfflineUser(MEERA);
    const store = makeStore();
    expect(await restoreSession(store.dispatch)).toBe('offline');
    expect(store.getState().auth).toMatchObject({
      status: 'signedIn',
      user: { id: 'u1', name: 'Meera', role: 'crocheter' },
      accessToken: null,
      offline: true,
    });
  });

  it('is signed out when nobody was saved', async () => {
    const store = makeStore();
    await restoreSession(store.dispatch);
    expect(store.getState().auth.status).toBe('signedOut');
  });
});

describe('make kits offline', () => {
  const offlineMeera = {
    auth: {
      status: 'signedIn',
      user: { id: 'u1', name: 'Meera', role: 'crocheter' },
      offline: true,
    },
  };

  it(
    'shows a saved kit, says the app is offline, and signs in again once back',
    { timeout: 15_000 },
    async () => {
      online = false;
      // The service worker answers with the saved copy.
      fetchMock.mockImplementation(async (req) => {
        const { pathname } = new URL(typeof req === 'string' ? req : req.url);
        if (pathname.endsWith('/designs/little-bee/kit'))
          return jsonResponse(200, { success: true, data: KIT });
        if (pathname.endsWith('/auth/refresh')) {
          return jsonResponse(200, { success: true, data: { user: MEERA, accessToken: 'fresh' } });
        }
        throw new TypeError('Failed to fetch');
      });
      const user = userEvent.setup();
      const { store } = renderApp('/designs/little-bee/kit', offlineMeera);
      const unwatch = watchConnection(store); // main.jsx does this for the app

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Little Bee' }),
      ).toBeInTheDocument();
      expect(screen.getByText('You’re offline.')).toBeInTheDocument();
      expect(
        screen.getByText(/Make kits you’ve opened on this device still work/),
      ).toBeInTheDocument();

      // Connected, but the first try to sign in fails: the notice offers to try again.
      fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
      await act(async () => setOnline(true));
      expect(await screen.findByText('Can’t reach the server.')).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Try again' }));

      await waitFor(() =>
        expect(screen.queryByText('Can’t reach the server.')).not.toBeInTheDocument(),
      );
      expect(store.getState().auth).toMatchObject({ offline: false, accessToken: 'fresh' });
      expect(screen.getByRole('heading', { level: 1, name: 'Little Bee' })).toBeInTheDocument();
      unwatch();
    },
  );

  it('explains when a kit was never opened on this device', async () => {
    online = false;
    fetchMock.mockResolvedValue(
      jsonResponse(503, {
        success: false,
        error: {
          code: 'OFFLINE',
          message:
            'Can’t reach the server, and this make kit isn’t saved on this device yet. Make kits you’ve opened before work offline.',
        },
      }),
    );
    renderApp('/designs/little-bee/kit', offlineMeera);
    expect(
      await screen.findByText(/this make kit isn’t saved on this device yet/),
    ).toBeInTheDocument();
  });

  it('shows nothing while online and signed in normally', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { success: true, data: KIT }));
    renderApp('/designs/little-bee/kit', {
      auth: { status: 'signedIn', user: MEERA, accessToken: 't' },
    });
    await screen.findByRole('heading', { level: 1, name: 'Little Bee' });
    expect(screen.queryByText(/still work/)).not.toBeInTheDocument();
  });
});
