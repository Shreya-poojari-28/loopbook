// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ServerWakeNotice } from '@/layouts/ServerWakeNotice.jsx';
import { api } from './api.js';
import { SLOW_AFTER_MS, isSlow, setRetryDelays, trackSlow } from './serverWake.js';
import { restoreSession } from './session.js';
import { makeStore } from './store.js';

const testApi = api.injectEndpoints({
  endpoints: (build) => ({
    wakeThing: build.query({ query: () => '/wake-thing' }),
    wakeChange: build.mutation({ query: () => ({ url: '/wake-thing', method: 'POST' }) }),
  }),
});

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const gateway = () => new Response('<html>Bad gateway</html>', { status: 502 });
const store = () =>
  makeStore({
    auth: {
      status: 'signedIn',
      user: { id: 'u1', role: 'customer' },
      accessToken: 't',
      preview: false,
    },
  });

let fetchMock;
beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  setRetryDelays([0, 0, 0]);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('reads while the server wakes up', () => {
  it('tries a read again after gateway and network errors', async () => {
    fetchMock
      .mockResolvedValueOnce(gateway())
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(json(200, { success: true, data: 'awake' }));
    const result = await store().dispatch(testApi.endpoints.wakeThing.initiate());
    expect(result.data).toBe('awake');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('gives up after the last try with a friendly message', async () => {
    fetchMock.mockImplementation(async () => gateway());
    const result = await store().dispatch(testApi.endpoints.wakeThing.initiate());
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(result.error).toMatchObject({ status: 502, code: 'SERVER_WAKING' });
    expect(result.error.message).toMatch(/still waking up/);

    fetchMock.mockReset();
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const offline = await store().dispatch(
      testApi.endpoints.wakeThing.initiate(undefined, { forceRefetch: true }),
    );
    expect(offline.error.message).toMatch(/It may still be waking up/);
  });

  it('doesn’t repeat other errors or changes', async () => {
    fetchMock.mockResolvedValueOnce(
      json(500, { success: false, error: { code: 'INTERNAL', message: 'Broken' } }),
    );
    await store().dispatch(testApi.endpoints.wakeThing.initiate());
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockReset();
    fetchMock.mockResolvedValue(gateway());
    await store().dispatch(testApi.endpoints.wakeChange.initiate());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('signs back in once the server answers', async () => {
    localStorage.setItem('loopbook:has-session', '1');
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(
      json(200, {
        success: true,
        data: { user: { id: 'u1', role: 'crocheter' }, accessToken: 'n' },
      }),
    );
    const s = makeStore();
    expect(await restoreSession(s.dispatch)).toBe('ok');
    expect(s.getState().auth.accessToken).toBe('n');
  });
});

describe('Waking up the server notice', () => {
  it('shows while a request takes long, and goes when it ends', async () => {
    vi.useFakeTimers();
    render(<ServerWakeNotice />);
    let finish;
    const pending = trackSlow(() => new Promise((resolve) => (finish = resolve)));

    expect(screen.queryByText('Waking up the server…')).toBeNull();
    await act(async () => vi.advanceTimersByTime(SLOW_AFTER_MS));
    expect(screen.getByText('Waking up the server…')).toBeInTheDocument();
    expect(isSlow()).toBe(true);

    await act(async () => {
      finish('done');
      await pending;
    });
    expect(screen.queryByText('Waking up the server…')).toBeNull();
    expect(isSlow()).toBe(false);
  });

  it('stays hidden for quick answers', async () => {
    vi.useFakeTimers();
    render(<ServerWakeNotice />);
    await act(async () => {
      await trackSlow(async () => 'quick');
      vi.advanceTimersByTime(SLOW_AFTER_MS * 2);
    });
    expect(screen.queryByText('Waking up the server…')).toBeNull();
  });
});
