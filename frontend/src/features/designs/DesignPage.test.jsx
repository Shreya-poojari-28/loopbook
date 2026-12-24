// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';

const img = (n) => ({
  url: `https://res.cloudinary.com/x/image/upload/v1/loopbook/p${n}.png`,
  publicId: `loopbook/p${n}`,
  alt: `Photo ${n} of the bee`,
});

const BEE = {
  id: 'd1',
  slug: 'little-bee',
  title: 'Little Bee',
  description: 'A tiny bee.',
  images: [img(1), img(2), img(3)],
  tags: ['bee'],
  difficulty: 'easy',
  yarnWeight: 'DK (3)',
  hookSize: '3.5 mm',
  materials: [{ item: 'Yellow DK yarn', quantity: '10 g' }, { item: 'Safety eyes' }],
  estimatedHours: 0.5,
  finishedSize: '6 cm',
  terminology: 'US',
  status: 'published',
  category: { id: 'c1', name: 'Amigurumi', slug: 'amigurumi' },
  original: null,
  kit: {
    hasVideo: true,
    chapters: 4,
    sections: ['Body', 'Wings'],
    rows: 18,
    abbreviations: 6,
    private: false,
  },
};

let design;
beforeEach(() => {
  design = BEE;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const path = new URL(req.url).pathname;
      if (path === '/api/v1/designs/little-bee')
        return jsonResponse(200, { success: true, data: design });
      if (path === '/api/v1/designs/little-bee/shops')
        return jsonResponse(200, { success: true, data: [] });
      return jsonResponse(404, {
        success: false,
        error: { code: 'NOT_FOUND', message: 'Design not found' },
      });
    }),
  );
});

const as = (user) => ({ auth: { status: 'signedIn', user, accessToken: 't' } });
const crocheter = { id: 'u1', name: 'Meera', role: 'crocheter' };

describe('design page', () => {
  it('shows the details', async () => {
    renderApp('/designs/little-bee');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Little Bee' }),
    ).toBeInTheDocument();
    expect(document.title).toBe('Little Bee · Loopbook');
    expect(screen.getByRole('link', { name: 'Amigurumi' })).toHaveAttribute(
      'href',
      '/designs?category=amigurumi',
    );
    expect(screen.getByText('About 30 minutes')).toBeInTheDocument();
    expect(screen.getByText('Yellow DK yarn')).toBeInTheDocument();
    expect(screen.getByText('10 g')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Photo 1 of the bee' })).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it('plays the finished item from the creator’s video, with credit', async () => {
    design = {
      ...BEE,
      clip: { youtubeId: 'dQw4w9WgXcQ', start: 120, end: 132 },
      credit: { name: 'Hooked Studio', url: 'https://www.youtube.com/@hooked' },
    };
    const { container } = renderApp('/designs/little-bee');
    const section = await screen.findByRole('region', { name: 'See it finished' });
    expect(within(section).getByTitle('Finished Little Bee, from the video')).toHaveAttribute(
      'src',
      expect.stringContaining('/embed/dQw4w9WgXcQ?rel=0&modestbranding=1&start=120&end=132'),
    );
    expect(within(section).getByRole('link', { name: 'Hooked Studio' })).toHaveAttribute(
      'href',
      'https://www.youtube.com/@hooked',
    );
    await expectNoA11yViolations(container);
  });

  it('shows no player when there is no clip', async () => {
    renderApp('/designs/little-bee');
    await screen.findByRole('heading', { level: 1, name: 'Little Bee' });
    expect(screen.queryByRole('region', { name: 'See it finished' })).not.toBeInTheDocument();
  });

  it('tells guests how to order and hides the make kit', async () => {
    renderApp('/designs/little-bee');
    expect(await screen.findByRole('region', { name: 'Who can make this' })).toBeInTheDocument();
    expect(screen.queryByText('In the make kit')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Open make kit' })).toBeNull();
    expect(screen.getByRole('link', { name: 'I crochet: open a shop' })).toHaveAttribute(
      'href',
      '/register?as=crocheter',
    );
  });

  it('gives crocheters the make kit and their shop', async () => {
    renderApp('/designs/little-bee', as(crocheter));
    expect(await screen.findByRole('link', { name: 'Open make kit' })).toHaveAttribute(
      'href',
      '/designs/little-bee/kit',
    );
    expect(screen.getByRole('link', { name: 'Offer in my shop' })).toBeInTheDocument();
    const kit = within(screen.getByRole('region', { name: 'In the make kit' }));
    expect(kit.getByText('Video tutorial with 4 chapters')).toBeInTheDocument();
    expect(kit.getByText(/18 rows in 2 parts \(Body, Wings\)/)).toBeInTheDocument();
  });

  it('locks another crocheter’s private pattern but lets the maker edit', async () => {
    design = { ...BEE, original: { id: 'u9', name: 'Priya' }, kit: { ...BEE.kit, private: true } };
    const { unmount } = renderApp('/designs/little-bee', as(crocheter));
    expect(await screen.findByRole('button', { name: 'Make kit is private' })).toBeDisabled();
    expect(screen.getByText('Original by Priya')).toBeInTheDocument();
    unmount();

    renderApp('/designs/little-bee', as({ ...crocheter, id: 'u9', name: 'Priya' }));
    expect(await screen.findByRole('link', { name: 'Open make kit' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit my design' })).toHaveAttribute(
      'href',
      '/shop/designs/d1/edit',
    );
  });

  it('lets admins edit library designs and open the make kit', async () => {
    renderApp('/designs/little-bee', as({ id: 'a1', name: 'Admin', role: 'admin' }));
    expect(await screen.findByRole('link', { name: 'Edit design' })).toHaveAttribute(
      'href',
      '/admin/designs/d1/edit',
    );
    expect(screen.getByRole('link', { name: 'Open make kit' })).toHaveAttribute(
      'href',
      '/designs/little-bee/kit',
    );
  });

  it('moves between photos with the arrows, thumbnails and keys', async () => {
    const user = userEvent.setup();
    renderApp('/designs/little-bee');
    const carousel = within(await screen.findByRole('region', { name: 'Photos of Little Bee' }));
    const status = () => carousel.getByText(/^Photo \d of 3$/).textContent;

    expect(status()).toBe('Photo 1 of 3');
    await user.click(carousel.getByRole('button', { name: 'Next photo' }));
    expect(status()).toBe('Photo 2 of 3');
    await user.click(carousel.getByRole('button', { name: 'Show photo 3' }));
    expect(status()).toBe('Photo 3 of 3');
    expect(carousel.getByRole('button', { name: 'Show photo 3' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    await user.click(carousel.getByRole('button', { name: 'Next photo' }));
    expect(status()).toBe('Photo 1 of 3');
    await user.keyboard('{ArrowLeft}');
    expect(status()).toBe('Photo 1 of 3'); // focus is on the button, not the photos
    carousel.getAllByRole('group')[0].parentElement.focus();
    await user.keyboard('{ArrowLeft}');
    expect(status()).toBe('Photo 3 of 3');
  });

  it('shows the not-found page for an unknown design', async () => {
    renderApp('/designs/nope');
    expect(
      await screen.findByRole('heading', { name: 'We couldn’t find that page' }),
    ).toBeInTheDocument();
  });
});
