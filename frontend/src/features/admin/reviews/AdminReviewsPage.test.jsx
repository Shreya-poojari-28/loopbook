// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fill } from '@/test/fill.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';

const item = (over) => ({
  id: 'o1',
  slug: 'cloud-pouch',
  title: 'Cloud Pouch',
  cover: null,
  category: { name: 'Bags', slug: 'bags' },
  difficulty: 'easy',
  estimatedHours: 3,
  tags: [],
  original: { id: 'u2', name: 'Priya' },
  description: 'A zip pouch shaped like a cloud.',
  hasVideo: true,
  sections: ['Front', 'Zip'],
  owner: { id: 'u2', name: 'Priya', email: 'priya@example.com', handle: 'priya-crochets' },
  review: 'pending',
  submittedAt: '2026-12-18T10:00:00.000Z',
  reviewReason: null,
  reviewedAt: null,
  reviewedBy: null,
  ...over,
});

let designs;
let calls;
let respond;

beforeEach(() => {
  designs = [
    item(),
    item({ id: 'o2', slug: 'sun-hat', title: 'Sun Hat', hasVideo: false, sections: [] }),
    item({
      id: 'o3',
      slug: 'old-bag',
      title: 'Old Bag',
      review: 'rejected',
      reviewReason: 'The photo is too dark',
      reviewedAt: '2026-12-10T10:00:00.000Z',
      reviewedBy: { id: 'a1', name: 'Shreya' },
    }),
  ];
  calls = [];
  respond = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const url = new URL(req.url);
      const path = url.pathname.replace('/api/v1', '');
      if (path === '/admin/reviews') {
        const review = url.searchParams.get('review');
        const items = designs.filter((d) => d.review === review);
        return jsonResponse(200, {
          success: true,
          data: items,
          meta: { page: 1, limit: 20, total: items.length, pages: 1 },
        });
      }
      const m = path.match(/^\/admin\/reviews\/(\w+)$/);
      if (m && req.method === 'PATCH') {
        const body = await req.json();
        calls.push({ id: m[1], ...body });
        if (respond) return respond(body);
        const d = designs.find((x) => x.id === m[1]);
        d.review = body.decision === 'approve' ? 'approved' : 'rejected';
        d.reviewReason = body.reason ?? null;
        d.reviewedAt = '2026-12-22T10:00:00.000Z';
        return jsonResponse(200, { success: true, data: { id: d.id, review: d.review } });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'Nope' } });
    }),
  );
});

const admin = {
  auth: { status: 'signedIn', user: { id: 'a1', name: 'Shreya', role: 'admin' }, accessToken: 't' },
};
const card = async (name) => within(await screen.findByRole('article', { name }));
const tab = (name) =>
  within(screen.getByRole('group', { name: 'Review state' })).getByRole('button', { name });

describe('AdminReviewsPage', () => {
  it('lists what is waiting with what an admin needs to check', async () => {
    renderApp('/admin/reviews', admin);
    const pouch = await card('Cloud Pouch');
    expect(tab('Waiting (2)')).toHaveAttribute('aria-pressed', 'true');
    expect(pouch.getByText('Priya')).toBeInTheDocument();
    expect(pouch.getByRole('link', { name: 'their shop' })).toHaveAttribute(
      'href',
      '/c/priya-crochets',
    );
    expect(pouch.getByText('Video · Pattern: Front, Zip')).toBeInTheDocument();
    expect(pouch.getByText('Shared 18 Dec')).toBeInTheDocument();
    expect(pouch.getByRole('link', { name: 'Video and pattern' })).toHaveAttribute(
      'href',
      '/designs/cloud-pouch/kit',
    );
    expect((await card('Sun Hat')).getByText('No video · No written pattern')).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('approves after a confirm', async () => {
    const user = userEvent.setup();
    renderApp('/admin/reviews', admin);
    await user.click((await card('Cloud Pouch')).getByRole('button', { name: 'Approve' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Add “Cloud Pouch” to the library?' }),
    );
    await user.click(dialog.getByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('“Cloud Pouch” is in the library now')).toBeInTheDocument();
    expect(calls).toEqual([{ id: 'o1', decision: 'approve' }]);
    expect(await screen.findByText('Waiting (1)')).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: 'Cloud Pouch' })).not.toBeInTheDocument();
  });

  it('needs a reason to reject, and shows it under Not approved', async () => {
    const user = userEvent.setup();
    renderApp('/admin/reviews', admin);
    await user.click((await card('Sun Hat')).getByRole('button', { name: 'Reject' }));
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Don’t add “Sun Hat” to the library' }),
    );
    const reason = dialog.getByLabelText(/Reason for the maker/);
    expect(reason).toHaveFocus();
    await user.type(reason, 'Too dark');
    await user.click(dialog.getByRole('button', { name: 'Reject' }));
    expect(
      await dialog.findByText('Tell the maker why, in at least 10 characters'),
    ).toBeInTheDocument();
    expect(calls).toEqual([]);

    await user.clear(reason);
    await fill(user, reason, 'There is no written pattern yet. Add the rows, then share it again.');
    await user.click(dialog.getByRole('button', { name: 'Reject' }));
    expect(await screen.findByText('Rejected. Priya sees your reason.')).toBeInTheDocument();
    expect(calls).toEqual([
      {
        id: 'o2',
        decision: 'reject',
        reason: 'There is no written pattern yet. Add the rows, then share it again.',
      },
    ]);

    await user.click(tab('Not approved'));
    const hat = await card('Sun Hat');
    expect(
      hat.getByText(
        'Reason: “There is no written pattern yet. Add the rows, then share it again.”',
      ),
    ).toBeInTheDocument();
    expect(hat.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    const old = await card('Old Bag');
    expect(old.getByText('Rejected 10 Dec by Shreya')).toBeInTheDocument();
  });

  it('says so when another admin decided first', async () => {
    const user = userEvent.setup();
    respond = () =>
      jsonResponse(409, {
        success: false,
        error: { code: 'NOT_PENDING', message: 'This design was already approved' },
      });
    renderApp('/admin/reviews', admin);
    await user.click((await card('Cloud Pouch')).getByRole('button', { name: 'Approve' }));
    const dialog = within(await screen.findByRole('dialog'));
    await user.click(dialog.getByRole('button', { name: 'Approve' }));
    expect(await screen.findByText('This design was already approved')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows an empty tab', async () => {
    renderApp('/admin/reviews?review=approved', admin);
    expect(await screen.findByText('No approved designs yet.')).toBeInTheDocument();
  });
});
