// @vitest-environment jsdom
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';

const top = (id, title, over) => ({
  id,
  title,
  slug: title.toLowerCase().replace(/ /g, '-'),
  views: 0,
  requests: 0,
  favourites: 0,
  original: null,
  ...over,
});

const weeks = Array.from({ length: 12 }, (_, i) => ({
  weekStart: new Date(Date.UTC(2026, 9, 5 + i * 7)).toISOString().slice(0, 10),
  requests: [3, 5, 4, 7, 6, 9, 8, 2, 0, 4, 6, 5][i],
  custom: i === 11 ? 2 : 0,
}));

const STATS = {
  users: { total: 40, customer: 30, crocheter: 9, admin: 1 },
  designs: {
    library: { published: 14, draft: 2, hidden: 0 },
    originals: { published: 6, draft: 1, hidden: 1 },
    pendingReviews: 2,
  },
  shops: { total: 12, acceptingCustom: 5 },
  requests: {
    total: 120,
    thisWeek: 5,
    byStatus: {
      sent: 4,
      accepted: 2,
      paid: 1,
      in_progress: 3,
      shipped: 1,
      finished: 100,
      declined: 6,
      cancelled: 3,
    },
  },
  topDesigns: {
    byRequests: [
      top('d1', 'Little Bee', { requests: 18 }),
      top('d2', 'Mango Bunny', { requests: 1, original: { id: 'u2', name: 'Priya' } }),
    ],
    byViews: [top('d3', 'Daisy Coaster', { views: 1200 })],
  },
  requestsPerWeek: weeks,
  timezone: 'Asia/Kolkata',
};

let stats;
beforeEach(() => {
  stats = structuredClone(STATS);
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const url = new URL(req.url);
      if (url.pathname === '/api/v1/admin/stats') {
        expect(url.searchParams.get('weeks')).toBe('12');
        return jsonResponse(200, { success: true, data: stats });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'Nope' } });
    }),
  );
});

const admin = {
  auth: { status: 'signedIn', user: { id: 'a1', name: 'Shreya', role: 'admin' }, accessToken: 't' },
};

describe('AdminDashboardPage', () => {
  it('shows the tiles and points to the review queue', async () => {
    renderApp('/admin', admin);
    expect(await screen.findByText('Library designs')).toBeInTheDocument();
    expect(screen.getByText('6 originals in shops · 2 drafts')).toBeInTheDocument();
    expect(screen.getByText('11 open · 120 in all')).toBeInTheDocument();
    expect(screen.getByText('5 take custom orders · 30 customers')).toBeInTheDocument();
    expect(screen.getByText('2 original designs are waiting for review.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Review now' })).toHaveAttribute(
      'href',
      '/admin/reviews',
    );
    await expectNoA11yViolations();
  });

  it('charts requests per week with a tooltip and a table', async () => {
    renderApp('/admin', admin);
    const chart = within(await screen.findByRole('figure', { name: /Requests per week/ }));
    const bars = chart.getAllByRole('button');
    expect(bars).toHaveLength(12);
    expect(bars[11]).toHaveAccessibleName('Week of 21 Dec: 5 requests, 2 custom');

    fireEvent.focus(bars[5]);
    const tip = chart.getByRole('tooltip');
    expect(tip).toHaveTextContent('9 requests');
    expect(tip).toHaveTextContent('Week of 9 Nov');

    const rows = chart.getAllByRole('row');
    expect(rows).toHaveLength(13);
    expect(
      within(rows[12])
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['21 Dec', '5', '2']);
  });

  it('lists the most requested and most viewed designs', async () => {
    renderApp('/admin', admin);
    const requested = within(await screen.findByRole('region', { name: 'Most requested' }));
    expect(requested.getByRole('link', { name: 'Little Bee' })).toHaveAttribute(
      'href',
      '/designs/little-bee',
    );
    expect(requested.getByText('18 requests')).toBeInTheDocument();
    expect(requested.getByText('1 request')).toBeInTheDocument();
    expect(requested.getByText('· by Priya')).toBeInTheDocument();
    const viewed = within(screen.getByRole('region', { name: 'Most viewed' }));
    expect(viewed.getByText('1,200 views')).toBeInTheDocument();
  });

  it('leaves out the review note when nothing is waiting', async () => {
    stats.designs.pendingReviews = 0;
    renderApp('/admin', admin);
    expect(await screen.findByText('Library designs')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Review now' })).not.toBeInTheDocument();
  });
});
