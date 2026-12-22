// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let loadYouTubeApi;

// The loader remembers its promise, so each test gets a fresh copy of the module.
beforeEach(async () => {
  vi.resetModules();
  ({ loadYouTubeApi } = await import('./youtubeApi.js'));
});

const script = () =>
  document.head.querySelector('script[src="https://www.youtube.com/iframe_api"]');

afterEach(() => {
  delete window.YT;
  delete window.onYouTubeIframeAPIReady;
  script()?.remove();
});

describe('loadYouTubeApi', () => {
  it('adds the script once and resolves when YouTube says it is ready', async () => {
    const calls = [];
    window.onYouTubeIframeAPIReady = () => calls.push('someone else');
    const first = loadYouTubeApi();
    const second = loadYouTubeApi();
    expect(document.head.querySelectorAll('script[src*="iframe_api"]')).toHaveLength(1);

    window.YT = { Player: class {} };
    window.onYouTubeIframeAPIReady();
    await expect(first).resolves.toBe(window.YT);
    await expect(second).resolves.toBe(window.YT);
    expect(calls).toEqual(['someone else']);
    // Already loaded: no new script.
    script().remove();
    await expect(loadYouTubeApi()).resolves.toBe(window.YT);
    expect(script()).toBeNull();
  });

  it('rejects when the script is blocked, and tries again next time', async () => {
    const attempt = loadYouTubeApi();
    script().dispatchEvent(new Event('error'));
    await expect(attempt).rejects.toThrow('failed to load');
    expect(script()).toBeNull();

    const retry = loadYouTubeApi();
    expect(script()).not.toBeNull();
    script().dispatchEvent(new Event('error'));
    await expect(retry).rejects.toThrow();
  });

  it('gives up when YouTube never answers', async () => {
    await expect(loadYouTubeApi({ timeout: 10 })).rejects.toThrow('timed out');
  });
});
