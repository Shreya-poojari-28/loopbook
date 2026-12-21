// @vitest-environment jsdom
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

let bodies;
let fetchMock;

beforeEach(() => {
  bodies = [];
  fetchMock = vi.fn(async (req) => {
    bodies.push(JSON.parse((await req.clone().text()) || 'null'));
    return fetchMock.responder(req);
  });
  vi.stubGlobal('fetch', fetchMock);
});

const admin = { id: 'a1', name: 'Shreya', role: 'admin' };
const ok = () =>
  jsonResponse(200, {
    success: true,
    data: { user: admin, accessToken: 't', sessionExpiresAt: '2030-01-01T18:30:00.000Z' },
  });

async function fillIn(user, { code = '123 456' } = {}) {
  await user.type(await screen.findByLabelText('Email'), 'admin@example.com');
  await user.type(screen.getByLabelText('Password'), 'correct-horse');
  await user.type(screen.getByLabelText('6-digit code from your authenticator app'), code);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('admin sign-in', () => {
  it('is a plain staff page that search engines are told to skip', async () => {
    renderApp('/admin/login');
    expect(await screen.findByText('Staff only.')).toBeInTheDocument();
    expect(document.querySelector('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );
    // No customer/crocheter choice or sign-up link: it doesn't look like the public sign-in.
    const main = within(screen.getByRole('main'));
    expect(main.queryByText(/customer|crocheter|create/i)).toBeNull();
  });

  it('sends the code without spaces and opens the admin page from ?next=', async () => {
    fetchMock.responder = ok;
    const user = userEvent.setup();
    const { router, store } = renderApp('/admin/login?next=%2Fadmin%2Freviews');

    await fillIn(user);

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/reviews'));
    expect(new URL(fetchMock.mock.calls[0][0].url).pathname).toBe('/api/v1/auth/admin/login');
    expect(bodies[0]).toEqual({
      email: 'admin@example.com',
      password: 'correct-horse',
      code: '123456',
    });
    expect(store.getState().auth.sessionExpiresAt).toBe('2030-01-01T18:30:00.000Z');
  });

  it('only returns to admin pages after signing in', async () => {
    fetchMock.responder = ok;
    const user = userEvent.setup();
    const { router } = renderApp('/admin/login?next=%2Finbox');

    await fillIn(user);

    await waitFor(() => expect(router.state.location.pathname).toBe('/admin'));
  });

  it('checks the code format before sending', async () => {
    const user = userEvent.setup();
    renderApp('/admin/login');

    await fillIn(user, { code: '12a45' });

    expect(
      await screen.findByText('Enter the 6-digit code from your authenticator app'),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows one message for any failure and clears the used code', async () => {
    fetchMock.responder = () =>
      jsonResponse(401, {
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Email, password or code is wrong' },
      });
    const user = userEvent.setup();
    renderApp('/admin/login');

    await fillIn(user);

    expect(await screen.findByText('Email, password or code is wrong')).toHaveAttribute(
      'role',
      'alert',
    );
    expect(screen.getByLabelText('6-digit code from your authenticator app')).toHaveValue('');
  });

  it('shows the wait message after too many tries', async () => {
    fetchMock.responder = () =>
      jsonResponse(429, {
        success: false,
        error: {
          code: 'TOO_MANY_REQUESTS',
          message: 'Too many attempts. Please wait 15 minutes and try again.',
        },
      });
    const user = userEvent.setup();
    renderApp('/admin/login');

    await fillIn(user);

    expect(await screen.findByText(/wait 15 minutes/)).toBeInTheDocument();
  });

  it('sends a signed-in admin straight to the dashboard', async () => {
    const { router } = renderApp('/admin/login', {
      auth: { status: 'signedIn', user: admin, accessToken: 't' },
    });
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin'));
  });

  it('still shows the form to a signed-in customer', async () => {
    renderApp('/admin/login', {
      auth: { status: 'signedIn', user: { id: 'c1', role: 'customer' }, accessToken: 't' },
    });
    expect(await screen.findByText('Staff only.')).toBeInTheDocument();
  });
});
