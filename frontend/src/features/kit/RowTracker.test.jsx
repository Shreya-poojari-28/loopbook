// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';
import { STORAGE_KEY } from './trackerSlice.js';

const REQUEST = 'aaaaaaaaaaaaaaaaaaaaaaaa';
const KIT = {
  id: 'd1',
  title: 'Little Bee',
  slug: 'little-bee',
  difficulty: 'easy',
  materials: [],
  video: null,
  pattern: {
    abbreviations: [],
    sections: [
      {
        title: 'Body',
        rows: [
          { label: 'R1', text: '6 sc in magic ring', stitchCount: 6 },
          { label: 'R2', text: 'inc x6', stitchCount: 12 },
        ],
      },
      { title: 'Wings', rows: [{ label: 'R1', text: 'ch 4' }] },
    ],
    notes: '',
  },
};

let server; // completedRows the API holds
let patches;
let failPatch; // optional (body) => Response

beforeEach(() => {
  server = [];
  patches = [];
  failPatch = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const { pathname } = new URL(req.url);
      if (pathname === '/api/v1/designs/little-bee/kit') {
        return jsonResponse(200, { success: true, data: KIT });
      }
      if (pathname === `/api/v1/requests/${REQUEST}/progress`) {
        if (req.method === 'GET') {
          return jsonResponse(200, { success: true, data: { completedRows: server } });
        }
        const body = JSON.parse(await req.text());
        patches.push(body);
        const failed = failPatch?.(body);
        if (failed) return failed;
        if (body.set) server = body.set;
        server = [...new Set([...server, ...(body.add ?? [])])].filter(
          (r) => !(body.remove ?? []).includes(r),
        );
        return jsonResponse(200, { success: true, data: { completedRows: server } });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'No' } });
    }),
  );
});

const as = (role) => ({
  auth: { status: 'signedIn', user: { id: 'u1', name: 'Meera', role }, accessToken: 't' },
});
const row = (name) => screen.getByRole('button', { name: new RegExp(name) });
const bar = () => screen.getByRole('progressbar', { name: 'Rows done' });
const saved = () => JSON.parse(localStorage.getItem(STORAGE_KEY));
const openKit = async (path, role = 'crocheter') => {
  const utils = renderApp(path, as(role));
  await screen.findByRole('heading', { level: 1, name: 'Little Bee' });
  return utils;
};

describe('row tracker', () => {
  it('ticks rows on this device when the kit isn’t opened for an order', async () => {
    const user = userEvent.setup();
    const { unmount } = await openKit('/designs/little-bee/kit');
    expect(screen.getByText('Ticks are saved on this device.')).toBeInTheDocument();
    expect(bar()).toHaveAttribute('aria-valuenow', '0');

    await user.click(row('R1 6 sc in magic ring'));
    expect(row('R1 6 sc in magic ring')).toHaveAttribute('aria-pressed', 'true');
    expect(bar()).toHaveAttribute('aria-valuetext', '1 of 3 rows done');
    expect(screen.getByText('1 of 3 rows · 33% done')).toBeInTheDocument();
    const body = within(screen.getByRole('region', { name: 'Body' }));
    expect(body.getByText('1/2')).toBeInTheDocument();
    expect(saved()).toEqual({ 'design:d1': { rows: ['Body-R1'], unsynced: false } });

    // Still ticked after a reload; nothing was sent to the API.
    unmount();
    await openKit('/designs/little-bee/kit');
    expect(row('R1 6 sc in magic ring')).toHaveAttribute('aria-pressed', 'true');
    expect(fetch.mock.calls.every(([req]) => req.method === 'GET')).toBe(true);
  });

  it('loads and saves ticks for an order, one tap at a time', async () => {
    const user = userEvent.setup();
    server = ['Body-R1'];
    await openKit(`/designs/little-bee/kit?request=${REQUEST}`);
    await waitFor(() =>
      expect(row('R1 6 sc in magic ring')).toHaveAttribute('aria-pressed', 'true'),
    );
    expect(screen.getByText('Saved to your account.')).toBeInTheDocument();

    await user.click(row('R2 inc x6'));
    await user.click(row('R1 6 sc in magic ring'));
    await waitFor(() => expect(patches).toEqual([{ add: ['Body-R2'] }, { remove: ['Body-R1'] }]));
    expect(server).toEqual(['Body-R2']);
    expect(await screen.findByText('Saved to your account.')).toBeInTheDocument();
    expect(saved()[`request:${REQUEST}`]).toEqual({ rows: ['Body-R2'], unsynced: false });
  });

  it('sends ticks made offline when the kit opens again', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ [`request:${REQUEST}`]: { rows: ['Wings-R1'], unsynced: true } }),
    );
    server = ['Body-R1'];
    await openKit(`/designs/little-bee/kit?request=${REQUEST}`);
    await waitFor(() => expect(patches).toEqual([{ set: ['Wings-R1'] }]));
    expect(await screen.findByText('Saved to your account.')).toBeInTheDocument();
    expect(row('R1 ch 4')).toHaveAttribute('aria-pressed', 'true');
    expect(saved()[`request:${REQUEST}`].unsynced).toBe(false);
  });

  it('keeps ticks on the device when saving fails, then catches up with the whole list', async () => {
    const user = userEvent.setup();
    failPatch = () =>
      jsonResponse(500, { success: false, error: { code: 'SERVER', message: 'Oops' } });
    await openKit(`/designs/little-bee/kit?request=${REQUEST}`);
    await screen.findByText('Saved to your account.');

    await user.click(row('R2 inc x6'));
    expect(await screen.findByText(/Couldn’t save to your account/)).toBeInTheDocument();
    expect(row('R2 inc x6')).toHaveAttribute('aria-pressed', 'true');
    expect(saved()[`request:${REQUEST}`].unsynced).toBe(true);

    failPatch = null;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Saved to your account.')).toBeInTheDocument();
    expect(patches.at(-1)).toEqual({ set: ['Body-R2'] });
    expect(server).toEqual(['Body-R2']);
  });

  it('says so when the order is closed', async () => {
    const user = userEvent.setup();
    failPatch = () =>
      jsonResponse(409, {
        success: false,
        error: { code: 'PROGRESS_CLOSED', message: 'Rows can be ticked once…' },
      });
    await openKit(`/designs/little-bee/kit?request=${REQUEST}`);
    await screen.findByText('Saved to your account.');
    await user.click(row('R2 inc x6'));
    expect(
      await screen.findByText('This order is closed, so new ticks are only kept on this device.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('celebrates once every row is ticked', async () => {
    const user = userEvent.setup();
    await openKit('/designs/little-bee/kit');
    await user.click(row('R1 6 sc in magic ring'));
    await user.click(row('R2 inc x6'));
    expect(screen.queryByText('You finished every row!')).not.toBeInTheDocument();
    await user.click(row('R1 ch 4'));
    expect(screen.getByText('You finished every row!')).toBeInTheDocument();
    expect(bar()).toHaveAttribute('aria-valuetext', '3 of 3 rows done');
    await expectNoA11yViolations();
    await user.click(row('R1 ch 4'));
    expect(screen.queryByText('You finished every row!')).not.toBeInTheDocument();
  });

  it('starts over after confirming', async () => {
    const user = userEvent.setup();
    server = ['Body-R1', 'Wings-R1'];
    await openKit(`/designs/little-bee/kit?request=${REQUEST}`);
    await screen.findByText('2 of 3 rows · 67% done');

    await user.click(screen.getByRole('button', { name: 'Start over' }));
    const dialog = await screen.findByRole('dialog', { name: 'Start over?' });
    await user.click(within(dialog).getByRole('button', { name: 'Clear ticks' }));
    await waitFor(() => expect(patches).toEqual([{ set: [] }]));
    expect(screen.getByText('0 of 3 rows · 0% done')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Start over' })).not.toBeInTheDocument();
  });

  it('keeps an admin’s ticks on the device even with an order in the link', async () => {
    const user = userEvent.setup();
    await openKit(`/designs/little-bee/kit?request=${REQUEST}`, 'admin');
    await user.click(row('R2 inc x6'));
    expect(screen.getByText('Ticks are saved on this device.')).toBeInTheDocument();
    expect(fetch.mock.calls.some(([req]) => req.url.includes('/requests/'))).toBe(false);
  });
});
