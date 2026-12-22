// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const CATEGORIES = [
  { id: 'c1', name: 'Amigurumi', slug: 'amigurumi', order: 1 },
  { id: 'c2', name: 'Bags', slug: 'bags', order: 2 },
];

const PHOTO = {
  url: 'https://res.cloudinary.com/x/image/upload/v1/loopbook/bee.png',
  publicId: 'loopbook/bee',
  alt: 'Yellow crochet bee',
};

const STORED = {
  id: 'd1',
  title: 'Little Bee',
  slug: 'little-bee',
  description: 'A tiny bee.',
  category: 'c1',
  difficulty: 'easy',
  tags: ['bee'],
  images: [PHOTO],
  materials: [{ item: 'Yellow DK yarn', quantity: '10 g' }],
  estimatedHours: 2,
  video: { youtubeId: 'dQw4w9WgXcQ', chapters: [{ seconds: 0, label: 'Body' }] },
  pattern: {
    abbreviations: [{ code: 'sc', meaning: 'single crochet' }],
    sections: [
      { title: 'Body', rows: [{ label: 'R1', text: '6 sc in magic ring', stitchCount: 6 }] },
    ],
    notes: '',
  },
  terminology: 'US',
  status: 'draft',
  owner: null,
};

let stored;
let calls;
let respond; // optional override for POST / PATCH

beforeEach(() => {
  stored = structuredClone(STORED);
  calls = [];
  respond = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const { pathname } = new URL(req.url);
      const body = req.method === 'GET' ? null : JSON.parse((await req.clone().text()) || 'null');
      calls.push({ method: req.method, path: pathname, body });
      if (respond && req.method !== 'GET') return respond(req, body);
      if (pathname === '/api/v1/categories')
        return jsonResponse(200, { success: true, data: CATEGORIES });
      if (req.method === 'GET' && pathname === `/api/v1/admin/designs/${stored.id}`) {
        return jsonResponse(200, { success: true, data: stored });
      }
      if (req.method === 'POST' && pathname === '/api/v1/designs') {
        stored = { ...STORED, ...body, id: 'd9', slug: 'honey-bear', video: null, images: [] };
        return jsonResponse(201, { success: true, data: stored });
      }
      if (req.method === 'PATCH' && pathname === `/api/v1/designs/${stored.id}`) {
        stored = { ...stored, ...body, video: stored.video };
        return jsonResponse(200, { success: true, data: stored });
      }
      return jsonResponse(404, {
        success: false,
        error: { code: 'NOT_FOUND', message: 'Not found' },
      });
    }),
  );
});

const admin = {
  auth: { status: 'signedIn', user: { id: 'a1', name: 'Shreya', role: 'admin' }, accessToken: 't' },
};
// Pastes the text instead of typing it key by key: each key re-renders the form, which adds up
// to seconds when every test file runs at once. Use user.type where the keys themselves matter.
const fill = async (user, field, text) => {
  await user.click(field);
  await user.paste(text);
};
const sent = (method) =>
  calls.filter((c) => c.method === method && c.path.startsWith('/api/v1/designs'));

describe('admin design editor', () => {
  // A whole flow through the real app in React's dev build: about 1.5 s alone, but 3.5–5.5 s while
  // every other test file runs too, which is at or past the 5 s default.
  it('creates a draft and moves to its edit page', { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/admin/designs/new', admin);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'New library design' }),
    ).toBeInTheDocument();
    await fill(user, screen.getByLabelText(/^Title/), 'Honey Bear');
    await waitFor(() => expect(screen.getByRole('option', { name: 'Bags' })).toBeInTheDocument());
    await user.selectOptions(screen.getByLabelText(/^Category/), 'Bags');
    await user.selectOptions(screen.getByLabelText(/^Difficulty/), 'Easy');
    await fill(user, screen.getByLabelText('Part 1 name'), 'Head');
    await fill(user, screen.getByLabelText('Row 1 instructions'), '6 sc in magic ring');
    await user.keyboard('{Enter}');
    // Enter adds the next row, numbered, with the cursor in it.
    expect(screen.getByLabelText('Row 2 label')).toHaveValue('R2');
    expect(screen.getByLabelText('Row 2 instructions')).toHaveFocus();
    await user.paste('inc x6');
    await fill(user, screen.getByLabelText('Row 2 stitch count'), '12');

    await user.click(screen.getByRole('button', { name: 'Save draft' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/designs/d9/edit'));
    const [post] = sent('POST');
    expect(post.body).toMatchObject({
      title: 'Honey Bear',
      category: 'c2',
      difficulty: 'easy',
      status: 'draft',
      video: null,
      pattern: {
        sections: [
          {
            title: 'Head',
            rows: [
              { label: 'R1', text: '6 sc in magic ring' },
              { label: 'R2', text: 'inc x6', stitchCount: 12 },
            ],
          },
        ],
      },
    });
    expect(post.body).not.toHaveProperty('slug');
    expect(await screen.findByText('Draft saved')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Honey Bear' }),
    ).toBeInTheDocument();
    // The new design came from the save, not a second load.
    expect(calls.some((c) => c.path === '/api/v1/admin/designs/d9')).toBe(false);
  });

  it('won’t publish without a photo and marks what’s missing', async () => {
    const user = userEvent.setup();
    renderApp('/admin/designs/new', admin);

    await user.click(await screen.findByRole('button', { name: 'Publish' }));

    expect(
      await screen.findByText('Some fields need a look. They’re marked in red.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Give the design a title')).toBeInTheDocument();
    expect(screen.getByText('Add at least one photo before publishing')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Title/)).toHaveAttribute('aria-invalid', 'true');
    expect(sent('POST')).toHaveLength(0);
  });

  it('loads a design, adds pasted rows and publishes it', async () => {
    const user = userEvent.setup();
    renderApp('/admin/designs/d1/edit', admin);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Little Bee' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^YouTube link/)).toHaveValue('https://youtu.be/dQw4w9WgXcQ');
    expect(screen.getByLabelText('Alt text for photo 1')).toHaveValue('Yellow crochet bee');
    expect(screen.getByRole('link', { name: 'View design page' })).toHaveAttribute(
      'href',
      '/designs/little-bee',
    );
    await waitFor(() => expect(screen.getByLabelText(/^Category/)).toHaveValue('c1'));

    await user.click(screen.getByRole('button', { name: 'Paste rows' }));
    await user.type(
      screen.getByLabelText('Paste rows, one per line'),
      'inc x6 (12){Enter}R3: (sc, inc) x6 (18)',
    );
    await user.click(screen.getByRole('button', { name: 'Add 2 rows' }));
    expect(screen.getByLabelText('Row 2 label')).toHaveValue('R2');
    expect(screen.getByLabelText('Row 3 instructions')).toHaveValue('(sc, inc) x6');
    expect(screen.getByText('Unsaved changes')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Publish' }));

    expect(await screen.findByText('Design published')).toBeInTheDocument();
    const [patch] = sent('PATCH');
    expect(patch.path).toBe('/api/v1/designs/d1');
    expect(patch.body).toMatchObject({
      status: 'published',
      slug: 'little-bee',
      video: { youtube: 'https://youtu.be/dQw4w9WgXcQ', chapters: [{ time: 0, label: 'Body' }] },
      images: [PHOTO],
    });
    expect(patch.body.pattern.sections[0].rows).toEqual([
      { label: 'R1', text: '6 sc in magic ring', stitchCount: 6 },
      { label: 'R2', text: 'inc x6', stitchCount: 12 },
      { label: 'R3', text: '(sc, inc) x6', stitchCount: 18 },
    ]);
    // Published now: the buttons follow.
    expect(await screen.findByRole('button', { name: 'Move to drafts' })).toBeInTheDocument();
    expect(screen.getByText('All changes saved')).toBeInTheDocument();
  });

  it('shows the API’s field errors under the fields', async () => {
    const user = userEvent.setup();
    respond = () =>
      jsonResponse(409, {
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'That slug is already used',
          fields: { slug: 'is already taken' },
        },
      });
    renderApp('/admin/designs/d1/edit', admin);

    await user.click(await screen.findByRole('button', { name: 'Save draft' }));

    expect(await screen.findByText('Is already taken')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Link name/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Couldn’t save. Check the fields marked in red.')).toBeInTheDocument();
  });

  it('asks before leaving with unsaved changes', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/admin/designs/d1/edit', admin);

    await user.type(await screen.findByLabelText(/^Title/), ' Deluxe');
    await user.click(screen.getByRole('link', { name: '← Designs' }));

    const dialog = await screen.findByRole('dialog', { name: 'Leave without saving?' });
    await user.click(within(dialog).getByRole('button', { name: 'Stay' }));
    expect(router.state.location.pathname).toBe('/admin/designs/d1/edit');

    await user.click(screen.getByRole('link', { name: '← Designs' }));
    await user.click(
      within(await screen.findByRole('dialog', { name: 'Leave without saving?' })).getByRole(
        'button',
        {
          name: 'Leave',
        },
      ),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/designs'));
  });

  it('doesn’t offer to edit a crocheter’s original', async () => {
    stored = { ...stored, owner: { id: 'u1', name: 'Priya' } };
    renderApp('/admin/designs/d1/edit', admin);

    expect(await screen.findByText(/This is Priya’s original design/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save draft' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to reviews' })).toHaveAttribute(
      'href',
      '/admin/reviews',
    );
  });

  it('says when the design doesn’t exist', async () => {
    renderApp('/admin/designs/nope/edit', admin);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Design not found' }),
    ).toBeInTheDocument();
  });
});
