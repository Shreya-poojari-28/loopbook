// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '@/test/renderApp.jsx';

let fetchMock;
beforeEach(() => {
  fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetchMock);
});

const signedInAs = (user) => ({
  auth: { status: 'signedIn', user: { id: 'u1', ...user }, accessToken: 't' },
});
// The footer repeats some links, so look in the header.
const header = () => within(screen.getByRole('banner'));
const mainNav = () => within(screen.getByRole('navigation', { name: 'Main' }));
const navLabels = () =>
  mainNav()
    .getAllByRole('link')
    .map((a) => a.textContent);

describe('app bar', () => {
  it('shows guests the crocheters, the library and a sign-in link', async () => {
    renderApp('/designs');
    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
    expect(navLabels()).toEqual(['Crocheters', 'Designs']);
    expect(mainNav().getByRole('link', { name: 'Designs' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('gives crocheters their work links', async () => {
    renderApp('/inbox', signedInAs({ name: 'Meera', role: 'crocheter' }));
    await screen.findByRole('button', { name: /Meera/ });
    expect(navLabels()).toEqual(['Inbox', 'My designs', 'Design library', 'My shop']);
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
  });

  it('gives admins the admin links and no "Saved designs"', async () => {
    const user = userEvent.setup();
    renderApp('/admin', signedInAs({ name: 'Shreya', role: 'admin' }));
    await user.click(await screen.findByRole('button', { name: /Shreya/ }));
    expect(navLabels()).toEqual(['Dashboard', 'Reviews', 'Designs', 'Library']);
    expect(screen.queryByRole('link', { name: 'Saved designs' })).toBeNull();
  });

  it('opens and closes the account menu', async () => {
    const user = userEvent.setup();
    renderApp(
      '/designs',
      signedInAs({ name: 'Asha', email: 'asha@example.com', role: 'customer' }),
    );
    const button = await screen.findByRole('button', { name: /Asha.*Customer/ });

    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('asha@example.com')).not.toBeVisible();

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('asha@example.com')).toBeVisible();

    await user.keyboard('{Escape}');
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(button).toHaveFocus();

    await user.click(button);
    await user.click(header().getByRole('link', { name: 'Saved designs' }));
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('signs out from a protected page and lands on the home page', async () => {
    const user = userEvent.setup();
    const { router, store } = renderApp(
      '/shop/settings',
      signedInAs({ name: 'Meera', role: 'crocheter' }),
    );

    await user.click(await screen.findByRole('button', { name: /Meera/ }));
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(store.getState().auth.status).toBe('signedOut'));
    expect(router.state.location.pathname).toBe('/');
    const paths = fetchMock.mock.calls.map(([req]) => new URL(req.url ?? req).pathname);
    expect(paths).toContain('/api/v1/auth/logout');
    expect(await screen.findByText('You’re signed out.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Sign in' })).toBeInTheDocument();
  });

  it('still signs out locally when the server can’t be reached', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    const user = userEvent.setup();
    const { store } = renderApp('/designs', signedInAs({ name: 'Asha', role: 'customer' }));

    await user.click(await screen.findByRole('button', { name: /Asha/ }));
    await user.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(store.getState().auth.status).toBe('signedOut'));
  });
});
