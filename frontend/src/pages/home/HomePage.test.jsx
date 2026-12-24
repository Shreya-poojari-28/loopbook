// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

const design = (n) => ({
  id: `d${n}`,
  slug: `design-${n}`,
  title: `Design ${n}`,
  cover: null,
  category: { name: 'Bags', slug: 'bags' },
  difficulty: 'easy',
  estimatedHours: 2,
  tags: [],
  original: null,
});
const shop = (n) => ({
  handle: `shop-${n}`,
  displayName: `Shop ${n}`,
  city: null,
  bio: null,
  designCount: 1,
  startingPrice: 100,
  acceptsCustom: false,
  covers: [],
});

let answers;
let calls;

beforeEach(() => {
  answers = {
    '/categories': [
      { name: 'Bags', slug: 'bags' },
      { name: 'Home decor', slug: 'home-decor' },
    ],
    '/designs': [design(1), design(2)],
    '/shops': [shop(1), shop(2), shop(3), shop(4)],
  };
  calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const url = new URL(req.url);
      const path = url.pathname.replace('/api/v1', '');
      calls.push(path + url.search);
      return answers[path]
        ? jsonResponse(200, { success: true, data: answers[path] })
        : jsonResponse(500, { success: false, error: { code: 'X', message: 'It broke' } });
    }),
  );
});

const settled = () =>
  waitFor(() => expect(screen.queryByRole('status', { busy: true })).toBeNull());
const headings = () => screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);

describe('home page', () => {
  it('leads to crocheters, categories, designs and shops', { timeout: 15_000 }, async () => {
    renderApp('/');
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Handmade crochet');
    expect(screen.getByRole('link', { name: 'Choose a crocheter' })).toHaveAttribute(
      'href',
      '/crocheters',
    );

    const categories = within(await screen.findByRole('region', { name: 'What would you like?' }));
    expect(categories.getByRole('link', { name: 'Home decor' })).toHaveAttribute(
      'href',
      '/designs?category=home-decor',
    );
    const newest = within(screen.getByRole('region', { name: 'Fresh off the hook' }));
    expect(await newest.findByRole('link', { name: /Design 2/ })).toHaveAttribute(
      'href',
      '/designs/design-2',
    );
    expect(calls).toContain('/designs?sort=newest&limit=4');
    const crocheters = within(await screen.findByRole('region', { name: 'Meet the crocheters' }));
    expect(crocheters.getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Open your shop' })).toHaveAttribute(
      'href',
      '/register?as=crocheter',
    );
    expect(screen.queryByText(/API/)).toBeNull();
    await expectNoA11yViolations();
  });

  it.each([
    ['are empty', { '/categories': [], '/designs': [], '/shops': [] }],
    ['don’t load', {}],
  ])('leaves out parts that %s', async (_, none) => {
    answers = none;
    renderApp('/');
    await settled();
    await waitFor(() => expect(headings()).toEqual(['How it works', 'Do you crochet?']));
  });

  it('doesn’t invite people who are signed in to sign up', async () => {
    renderApp('/', {
      auth: { status: 'signedIn', user: { id: 'u1', name: 'Asha', role: 'customer' } },
    });
    await screen.findByRole('region', { name: 'Meet the crocheters' });
    expect(screen.queryByText('Do you crochet?')).toBeNull();
  });
});
