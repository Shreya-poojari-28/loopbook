import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api.js';
import { restoreSession } from './session.js';
import { makeStore } from './store.js';

const testApi = api.injectEndpoints({
  endpoints: (build) => ({
    thing: build.query({
      query: (n = 1) => `/thing/${n}`,
      transformResponse: (data, meta) => ({ data, page: meta?.page }),
    }),
  }),
});

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const expired = () =>
  json(401, { success: false, error: { code: 'TOKEN_EXPIRED', message: 'expired' } });
const signedInState = (token = 'old-token') => ({
  auth: {
    status: 'signedIn',
    user: { id: 'u1', role: 'customer' },
    accessToken: token,
    preview: false,
  },
});

let fetchMock;
const calls = () =>
  fetchMock.mock.calls.map(([req, init]) => {
    const url = typeof req === 'string' ? req : req.url;
    const headers = req instanceof Request ? req.headers : new Headers(init?.headers);
    return { path: new URL(url).pathname, auth: headers.get('authorization') };
  });

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  const stored = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (k) => stored.get(k) ?? null,
    setItem: (k, v) => stored.set(k, String(v)),
    removeItem: (k) => stored.delete(k),
  });
});
afterEach(() => vi.unstubAllGlobals());

describe('baseQueryWithReauth', () => {
  it('sends the access token and unwraps { success, data, meta }', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { success: true, data: [1, 2], meta: { total: 2 } }));
    const store = makeStore(signedInState());

    const result = await store.dispatch(testApi.endpoints.thing.initiate(1));

    expect(result.data).toEqual({ data: [1, 2], page: { total: 2 } });
    expect(calls()).toEqual([{ path: '/api/v1/thing/1', auth: 'Bearer old-token' }]);
  });

  it('refreshes once on TOKEN_EXPIRED and retries with the new token', async () => {
    fetchMock
      .mockResolvedValueOnce(expired())
      .mockResolvedValueOnce(
        json(200, {
          success: true,
          data: { user: { id: 'u1', role: 'customer' }, accessToken: 'new-token' },
        }),
      )
      .mockResolvedValueOnce(json(200, { success: true, data: 'ok' }));
    const store = makeStore(signedInState());

    const result = await store.dispatch(testApi.endpoints.thing.initiate(1));

    expect(result.data.data).toBe('ok');
    expect(calls()).toEqual([
      { path: '/api/v1/thing/1', auth: 'Bearer old-token' },
      { path: '/api/v1/auth/refresh', auth: null },
      { path: '/api/v1/thing/1', auth: 'Bearer new-token' },
    ]);
    expect(store.getState().auth.accessToken).toBe('new-token');
  });

  it('shares one refresh between requests that expire together', async () => {
    let releaseRefresh;
    fetchMock.mockImplementation((req) => {
      const path = new URL(req.url ?? req).pathname;
      if (path === '/api/v1/auth/refresh') {
        return new Promise((resolve) => {
          releaseRefresh = () =>
            resolve(
              json(200, { success: true, data: { user: { id: 'u1' }, accessToken: 'new-token' } }),
            );
        });
      }
      const auth = req.headers.get('authorization');
      return Promise.resolve(
        auth === 'Bearer new-token' ? json(200, { success: true, data: path }) : expired(),
      );
    });
    const store = makeStore(signedInState());

    const pending = [1, 2, 3].map((n) => store.dispatch(testApi.endpoints.thing.initiate(n)));
    await vi.waitFor(() => expect(releaseRefresh).toBeTypeOf('function'));
    await new Promise((r) => setTimeout(r, 20));
    releaseRefresh();
    const results = await Promise.all(pending);

    expect(results.map((r) => r.data.data)).toEqual([
      '/api/v1/thing/1',
      '/api/v1/thing/2',
      '/api/v1/thing/3',
    ]);
    expect(calls().filter((c) => c.path === '/api/v1/auth/refresh')).toHaveLength(1);
  });

  it('signs out when the refresh is refused, and returns the original error', async () => {
    fetchMock.mockResolvedValueOnce(expired()).mockResolvedValueOnce(
      json(401, {
        success: false,
        error: { code: 'SESSION_EXPIRED', message: 'Your session has ended.' },
      }),
    );
    const store = makeStore(signedInState());

    const result = await store.dispatch(testApi.endpoints.thing.initiate(1));

    expect(result.error).toMatchObject({ status: 401, code: 'TOKEN_EXPIRED' });
    expect(store.getState().auth).toMatchObject({
      status: 'signedOut',
      user: null,
      accessToken: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not refresh for other 401s (e.g. a wrong password)', async () => {
    fetchMock.mockResolvedValueOnce(
      json(401, {
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is wrong' },
      }),
    );
    const store = makeStore(signedInState());

    const result = await store.dispatch(testApi.endpoints.thing.initiate(1));

    expect(result.error).toEqual({
      status: 401,
      code: 'INVALID_CREDENTIALS',
      message: 'Email or password is wrong',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('keeps validation fields and reports network failures plainly', async () => {
    fetchMock
      .mockResolvedValueOnce(
        json(422, {
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Check the form',
            fields: { email: 'Invalid' },
          },
        }),
      )
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const store = makeStore(signedInState());

    const invalid = await store.dispatch(testApi.endpoints.thing.initiate(1));
    const offline = await store.dispatch(testApi.endpoints.thing.initiate(2));

    expect(invalid.error.fields).toEqual({ email: 'Invalid' });
    expect(offline.error).toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
  });
});

describe('restoreSession', () => {
  it('signs back in from the refresh cookie after an earlier sign-in', async () => {
    localStorage.setItem('loopbook:has-session', '1');
    fetchMock.mockResolvedValueOnce(
      json(200, {
        success: true,
        data: { user: { id: 'u1', role: 'crocheter' }, accessToken: 't' },
      }),
    );
    const store = makeStore();
    await restoreSession(store.dispatch);
    expect(store.getState().auth).toMatchObject({ status: 'signedIn', accessToken: 't' });
  });

  it('forgets the hint when the saved session has ended', async () => {
    localStorage.setItem('loopbook:has-session', '1');
    fetchMock.mockResolvedValueOnce(
      json(401, { success: false, error: { code: 'SESSION_EXPIRED' } }),
    );
    const store = makeStore();
    await restoreSession(store.dispatch);
    expect(store.getState().auth.status).toBe('signedOut');
    expect(localStorage.getItem('loopbook:has-session')).toBeNull();
  });

  it('skips the refresh call for browsers that never signed in', async () => {
    const store = makeStore();
    await restoreSession(store.dispatch);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(store.getState().auth.status).toBe('signedOut');
  });
});
