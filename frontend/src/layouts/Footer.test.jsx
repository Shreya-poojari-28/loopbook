// @vitest-environment jsdom
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { yarnFor } from '@/components/art/yarnColors.js';
import { expectNoA11yViolations } from '@/test/axe.js';
import { renderApp } from '@/test/renderApp.jsx';

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 204 })),
  );
});

const footerLinks = () =>
  within(screen.getByRole('navigation', { name: 'Footer' }))
    .getAllByRole('link')
    .map((a) => [a.textContent, a.getAttribute('href')]);
const signedInAs = (role) => ({
  auth: { status: 'signedIn', user: { id: 'u1', name: 'Asha', role }, accessToken: 't' },
});

describe('footer', () => {
  it('invites guests to open a shop or sign in', async () => {
    renderApp('/nope');
    expect(footerLinks()).toEqual([
      ['Crocheters', '/crocheters'],
      ['Designs', '/designs'],
      ['Open a shop', '/register?as=crocheter'],
      ['Sign in or join', '/login'],
    ]);
    expect(screen.getByRole('group', { name: 'Colour theme' })).toBeInTheDocument();
    await expectNoA11yViolations();
  });

  it.each([
    ['customer', ['Crocheters', 'Designs', 'My requests', 'Saved designs']],
    ['crocheter', ['Inbox', 'My designs', 'Design library', 'My shop', 'Saved designs']],
    ['admin', ['Dashboard', 'Reviews', 'Designs', 'Library']],
  ])('gives a %s their own links', (role, labels) => {
    renderApp('/nope', signedInAs(role));
    expect(footerLinks().map(([label]) => label)).toEqual(labels);
  });

  it('doesn’t offer signing in before it knows who’s here', () => {
    renderApp('/nope', { auth: { status: 'loading' } });
    expect(footerLinks().map(([label]) => label)).toEqual(['Crocheters', 'Designs']);
  });
});

describe('yarn colour of a person', () => {
  it('stays the same and differs between people', () => {
    expect(yarnFor('6b28c864feae05855b4f70c4')).toBe(yarnFor('6b28c864feae05855b4f70c4'));
    const colors = new Set(Array.from({ length: 60 }, (_, i) => yarnFor(`user-${i}`)));
    expect([...colors].sort()).toEqual(['blue', 'lilac', 'mint', 'orange', 'pink', 'yellow']);
  });
});
