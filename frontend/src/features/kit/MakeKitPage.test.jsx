// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const KIT = {
  id: 'd1',
  title: 'Little Bee',
  slug: 'little-bee',
  difficulty: 'easy',
  terminology: 'US',
  yarnWeight: 'DK (3)',
  hookSize: '3.5 mm',
  estimatedHours: 2,
  materials: [
    { item: 'Yellow DK yarn', quantity: '10 g' },
    { item: 'Safety eyes', quantity: '2' },
  ],
  credit: { name: 'Hooked Studio', url: 'https://www.youtube.com/@hooked' },
  cover: null,
  original: null,
  video: {
    youtubeId: 'dQw4w9WgXcQ',
    chapters: [
      { seconds: 0, label: 'Intro' },
      { seconds: 134, label: 'Body' },
      { seconds: 3734, label: 'Wings' },
    ],
  },
  pattern: {
    abbreviations: [
      { code: 'sc', meaning: 'single crochet' },
      { code: 'inc', meaning: 'increase' },
    ],
    sections: [
      {
        title: 'Body',
        videoSeconds: 134,
        rows: [
          { label: 'R1', text: '6 sc in magic ring', stitchCount: 6 },
          { label: 'R2', text: 'inc x6', stitchCount: 12 },
        ],
      },
      { title: 'Wings', rows: [{ label: 'R1', text: 'ch 4, sl st to join' }] },
    ],
    notes: 'Stuff firmly before closing.',
  },
};

let kit;
let respond;

beforeEach(() => {
  kit = structuredClone(KIT);
  respond = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const { pathname } = new URL(req.url);
      if (respond) return respond(pathname);
      if (pathname === '/api/v1/designs/little-bee/kit') {
        return jsonResponse(200, { success: true, data: kit });
      }
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'No' } });
    }),
  );
});

const as = (role) => ({
  auth: { status: 'signedIn', user: { id: 'u1', name: 'Meera', role }, accessToken: 't' },
});
const player = () => screen.getByTitle('Video tutorial: Little Bee');

describe('make kit page', () => {
  it('shows the video, materials and written pattern', async () => {
    renderApp('/designs/little-bee/kit', as('crocheter'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Little Bee' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Design' })).toHaveAttribute(
      'href',
      '/designs/little-bee',
    );

    expect(player()).toHaveAttribute(
      'src',
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1',
    );
    expect(screen.getByRole('link', { name: 'Hooked Studio' })).toHaveAttribute(
      'href',
      'https://www.youtube.com/@hooked',
    );

    const materials = within(screen.getByRole('region', { name: 'Materials' }));
    expect(materials.getByText('Yellow DK yarn')).toBeInTheDocument();
    expect(materials.getByText('10 g')).toBeInTheDocument();
    expect(screen.getByText('3.5 mm')).toBeInTheDocument();

    const pattern = within(screen.getByRole('region', { name: 'Written pattern' }));
    const body = within(pattern.getByRole('region', { name: 'Body' }));
    const rows = body.getAllByRole('listitem');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('R1 6 sc in magic ring Stitch count: (6)');
    expect(
      within(pattern.getByRole('region', { name: 'Wings' })).getByRole('button', {
        name: /R1 ch 4, sl st to join/,
      }),
    ).toBeInTheDocument();
    expect(pattern.getByRole('group', { name: 'Crochet terms' })).toBeInTheDocument();
    expect(pattern.getByText('Written in US terms')).toBeInTheDocument();
    const abbr = within(pattern.getByRole('region', { name: /Abbreviations/ }));
    expect(abbr.getByText('single crochet')).toBeInTheDocument();
    expect(pattern.getByText('Stuff firmly before closing.')).toBeInTheDocument();
  });

  it('starts the video at a chapter when one is picked', async () => {
    const user = userEvent.setup();
    renderApp('/designs/little-bee/kit', as('crocheter'));
    const chapters = within(await screen.findByRole('navigation', { name: 'Video chapters' }));
    expect(chapters.getByRole('button', { name: '1:02:14 Wings' })).toBeInTheDocument();

    const body = chapters.getByRole('button', { name: '2:14 Body' });
    expect(body).toHaveAttribute('aria-pressed', 'false');
    await user.click(body);
    expect(body).toHaveAttribute('aria-pressed', 'true');
    expect(player().getAttribute('src')).toContain('start=134&autoplay=1');

    await user.click(chapters.getByRole('button', { name: '0:00 Intro' }));
    expect(player().getAttribute('src')).toMatch(/modestbranding=1&autoplay=1$/);
    expect(body).toHaveAttribute('aria-pressed', 'false');
  });

  it('works without a video or a written pattern', async () => {
    kit = { ...kit, video: null, credit: undefined, pattern: { sections: [], abbreviations: [] } };
    renderApp('/designs/little-bee/kit', as('crocheter'));
    expect(await screen.findByText(/has no video tutorial/)).toBeInTheDocument();
    expect(screen.queryByTitle(/Video tutorial/)).not.toBeInTheDocument();
    expect(screen.getByText(/has no written pattern yet/)).toBeInTheDocument();
  });

  it('lets admins in, but not customers', async () => {
    const { unmount } = renderApp('/designs/little-bee/kit', as('admin'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Little Bee' }),
    ).toBeInTheDocument();
    unmount();

    renderApp('/designs/little-bee/kit', as('customer'));
    expect(
      await screen.findByRole('heading', { name: /This page is for crocheters/ }),
    ).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1); // only the admin's request
  });

  it('sends signed-out visitors to sign in', async () => {
    const { router } = renderApp('/designs/little-bee/kit');
    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  it('explains a private pattern and shows the 404 page for unknown designs', async () => {
    respond = () =>
      jsonResponse(403, {
        success: false,
        error: { code: 'PATTERN_PRIVATE', message: 'The maker keeps this pattern private' },
      });
    const { unmount } = renderApp('/designs/little-bee/kit', as('crocheter'));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'This make kit is private' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Design' })).toBeInTheDocument();
    unmount();

    respond = null;
    renderApp('/designs/nothing-here/kit', as('crocheter'));
    expect(await screen.findByText(/couldn’t find that page/)).toBeInTheDocument();
  });

  it('offers a retry when the server fails', async () => {
    const user = userEvent.setup();
    respond = () =>
      jsonResponse(500, { success: false, error: { code: 'SERVER', message: 'Server hiccup' } });
    renderApp('/designs/little-bee/kit', as('crocheter'));
    expect(await screen.findByText('Server hiccup')).toBeInTheDocument();
    respond = null;
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Little Bee' }),
    ).toBeInTheDocument();
  });
});
