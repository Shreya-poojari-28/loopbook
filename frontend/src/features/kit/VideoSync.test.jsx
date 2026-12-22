// @vitest-environment jsdom
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { indexAt } from './useVideoSync.js';

const KIT = {
  id: 'd1',
  title: 'Little Bee',
  slug: 'little-bee',
  difficulty: 'easy',
  terminology: 'US',
  materials: [],
  video: {
    youtubeId: 'dQw4w9WgXcQ',
    chapters: [
      { seconds: 0, label: 'Intro' },
      { seconds: 134, label: 'Body' },
      { seconds: 300, label: 'Wings' },
    ],
  },
  pattern: {
    abbreviations: [],
    sections: [
      { title: 'Body', videoSeconds: 134, rows: [{ label: 'R1', text: '6 sc in MR' }] },
      { title: 'Wings', videoSeconds: 300, rows: [{ label: 'R1', text: 'ch 4' }] },
      { title: 'Finishing', rows: [{ label: 'F1', text: 'Sew on the wings' }] },
    ],
    notes: '',
  },
};

let kit;
let players;

/** Stand-in for YouTube's player: ready right away, plays when asked. */
class FakePlayer {
  constructor(element, { events }) {
    this.element = element;
    this.events = events;
    this.time = 0;
    this.seekTo = vi.fn((seconds) => {
      this.time = seconds;
    });
    this.playVideo = vi.fn(() => this.events.onStateChange({ target: this, data: 1 }));
    players.push(this);
    queueMicrotask(() => events.onReady({ target: this }));
  }

  getCurrentTime() {
    return this.time;
  }
}

beforeEach(() => {
  kit = structuredClone(KIT);
  players = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => jsonResponse(200, { success: true, data: kit })),
  );
});

afterEach(() => {
  delete window.YT;
  document.head.querySelector('script[src*="iframe_api"]')?.remove();
});

const crocheter = {
  auth: {
    status: 'signedIn',
    user: { id: 'u1', name: 'Meera', role: 'crocheter' },
    accessToken: 't',
  },
};
const openKit = async () => {
  renderApp('/designs/little-bee/kit', crocheter);
  await screen.findByRole('heading', { level: 1, name: 'Little Bee' });
};
const iframe = () => screen.getByTitle('Video tutorial: Little Bee');
const chapter = (name) =>
  within(screen.getByRole('navigation', { name: 'Video chapters' })).getByRole('button', { name });
const section = (name) => within(screen.getByRole('region', { name: new RegExp(`^${name}`) }));

describe('video and pattern sync', () => {
  it('plays the video from a section without reloading it', async () => {
    const user = userEvent.setup();
    window.YT = { Player: FakePlayer };
    await openKit();
    const src = iframe().getAttribute('src');
    expect(src).toContain('enablejsapi=1');

    await user.click(screen.getByRole('button', { name: 'Play the video from 2:14 (Body)' }));
    await waitFor(() => expect(players[0]?.playVideo).toHaveBeenCalled());
    expect(players[0].element).toBe(iframe());
    expect(players[0].seekTo).toHaveBeenCalledWith(134, true);
    expect(iframe().getAttribute('src')).toBe(src);

    expect(chapter('2:14 Body')).toHaveAttribute('aria-current', 'true');
    expect(section('Body').getByText('In the video now')).toBeInTheDocument();
    // Parts without a time in the video get no button.
    expect(
      section('Finishing').queryByRole('button', { name: /Play the video/ }),
    ).not.toBeInTheDocument();
  });

  it('follows the video as it plays, and chapters seek the same player', async () => {
    const user = userEvent.setup();
    window.YT = { Player: FakePlayer };
    await openKit();
    expect(screen.queryByText('In the video now')).not.toBeInTheDocument();

    await user.click(chapter('0:00 Intro'));
    await waitFor(() => expect(players[0]?.seekTo).toHaveBeenCalledWith(0, true));
    expect(chapter('0:00 Intro')).toHaveAttribute('aria-current', 'true');
    expect(screen.queryByText('In the video now')).not.toBeInTheDocument();

    // The video reaches the wings.
    const player = players[0];
    player.time = 312;
    act(() => player.events.onStateChange({ target: player, data: 1 }));
    expect(chapter('5:00 Wings')).toHaveAttribute('aria-current', 'true');
    expect(chapter('0:00 Intro')).not.toHaveAttribute('aria-current');
    expect(section('Wings').getByText('In the video now')).toBeInTheDocument();
    expect(players).toHaveLength(1);
  });

  it('restarts the video at that time when YouTube’s player script is blocked', async () => {
    const user = userEvent.setup();
    await openKit();
    await user.click(chapter('2:14 Body'));
    const script = document.head.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    expect(script).not.toBeNull();
    act(() => script.dispatchEvent(new Event('error')));

    await waitFor(() => expect(iframe().getAttribute('src')).toContain('start=134&autoplay=1'));
    expect(chapter('2:14 Body')).toHaveAttribute('aria-current', 'true');
  });

  it('shows no play buttons when the design has no video', async () => {
    kit = { ...kit, video: null };
    await openKit();
    expect(screen.queryByRole('button', { name: /Play the video/ })).not.toBeInTheDocument();
  });
});

describe('indexAt', () => {
  it('finds the part playing, skipping parts without a time', () => {
    expect(indexAt([0, 134, 300], null)).toBe(-1);
    expect(indexAt([0, 134, 300], 133)).toBe(0);
    expect(indexAt([0, 134, 300], 134)).toBe(1);
    expect(indexAt([134, undefined, 300], 400)).toBe(2);
    expect(indexAt([134, 300], 10)).toBe(-1);
  });
});
