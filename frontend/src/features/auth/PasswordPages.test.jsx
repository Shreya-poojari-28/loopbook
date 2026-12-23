// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '@/test/axe.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

let calls;
let respond;

beforeEach(() => {
  calls = [];
  respond = () => jsonResponse(200, { success: true, data: { message: 'ok' } });
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const body = JSON.parse((await req.clone().text()) || 'null');
      calls.push({ path: new URL(req.url).pathname, body });
      return respond(req);
    }),
  );
});

const fail = (status, code, message) => () =>
  jsonResponse(status, { success: false, error: { code, message } });

describe('forgot password', () => {
  // The first test also loads the pages: under 2 s alone, but past the 5 s default on a busy computer.
  it(
    'opens from sign-in with the typed email, and goes back to the same sign-in page',
    { timeout: 15_000 },
    async () => {
      const user = userEvent.setup();
      const { router } = renderApp('/login?as=crocheter&next=%2Finbox');

      await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
      await user.click(screen.getByRole('button', { name: 'Forgot password?' }));

      expect(
        await screen.findByRole('heading', { name: 'Forgot your password?' }),
      ).toBeInTheDocument();
      expect(screen.getByLabelText('Email')).toHaveValue('asha@example.com');
      expect(router.state.location.search).not.toContain('asha');
      await expectNoA11yViolations();

      await user.click(screen.getByRole('link', { name: 'Back to sign in' }));
      expect(router.state.location.pathname).toBe('/login');
      expect(router.state.location.search).toBe('?as=crocheter&next=%2Finbox');
    },
  );

  it('asks for the email and doesn’t say whether it has an account', async () => {
    const user = userEvent.setup();
    renderApp('/forgot-password');

    await user.type(await screen.findByLabelText('Email'), ' asha@example.com ');
    await user.click(screen.getByRole('button', { name: 'Email me a link' }));

    const heading = await screen.findByRole('heading', { name: 'Check your email' });
    expect(heading).toHaveFocus();
    expect(screen.getByText(/has an account, a link/)).toHaveTextContent(
      'If asha@example.com has an account',
    );
    expect(calls).toEqual([
      { path: '/api/v1/auth/forgot-password', body: { email: 'asha@example.com' } },
    ]);
    await expectNoA11yViolations();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByLabelText('Email')).toHaveValue('asha@example.com');
  });

  it('checks the email before sending', async () => {
    const user = userEvent.setup();
    renderApp('/forgot-password');

    await user.type(await screen.findByLabelText('Email'), 'asha');
    await user.click(screen.getByRole('button', { name: 'Email me a link' }));

    expect(await screen.findByText('Enter a valid email address')).toBeInTheDocument();
    expect(calls).toEqual([]);
  });

  it.each([
    [503, 'EMAIL_UNAVAILABLE', 'Resetting a password by email isn’t available right now.'],
    [429, 'TOO_MANY_REQUESTS', 'Too many reset emails asked for. Please try again in an hour.'],
  ])('shows the server’s message for %i', async (status, code, message) => {
    respond = fail(status, code, message);
    const user = userEvent.setup();
    renderApp('/forgot-password');

    await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
    await user.click(screen.getByRole('button', { name: 'Email me a link' }));

    expect(await screen.findByText(message)).toHaveAttribute('role', 'alert');
    expect(screen.queryByText('Check your email')).toBeNull();
  });
});

describe('reset password', () => {
  const submit = async (user, password = 'brand-new-pass') => {
    await user.type(await screen.findByLabelText('New password'), password);
    await user.click(screen.getByRole('button', { name: 'Change password' }));
  };

  it('sends the token from the link, signs out here and goes to sign-in', async () => {
    const user = userEvent.setup();
    const { router, store } = renderApp('/reset-password#token=abc_-123', {
      auth: { status: 'signedIn', user: { id: 'u1', role: 'customer' }, accessToken: 't' },
    });

    await screen.findByLabelText('New password');
    await expectNoA11yViolations();
    await submit(user);

    expect(await screen.findByText('Password changed. Sign in with the new one.')).toHaveAttribute(
      'role',
      'status',
    );
    expect(router.state.location).toMatchObject({ pathname: '/login', hash: '' });
    expect(router.state.historyAction).toBe('REPLACE');
    expect(store.getState().auth).toMatchObject({ status: 'signedOut', accessToken: null });
    expect(calls[0]).toEqual({
      path: '/api/v1/auth/reset-password',
      body: { token: 'abc_-123', password: 'brand-new-pass' },
    });
  });

  it('uses the same password rules as sign-up', async () => {
    const user = userEvent.setup();
    renderApp('/reset-password#token=abc');

    await submit(user, 'short');

    expect(await screen.findByText('Use at least 8 characters')).toBeInTheDocument();
    expect(calls).toEqual([]);
  });

  it('offers a new link when this one has expired or was used', async () => {
    respond = fail(400, 'RESET_LINK_INVALID', 'This link has expired or was already used.');
    const user = userEvent.setup();
    const { router } = renderApp('/reset-password#token=old');

    await submit(user);

    expect(await screen.findByRole('heading', { name: 'This link no longer works' })).toHaveFocus();
    await user.click(screen.getByRole('link', { name: 'Get a new link' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/forgot-password'));
  });

  it('starts over when another link is opened in the same tab', async () => {
    respond = fail(400, 'RESET_LINK_INVALID', 'Expired');
    const user = userEvent.setup();
    const { router } = renderApp('/reset-password#token=old');
    await submit(user);
    await screen.findByText('This link no longer works');

    await router.navigate('/reset-password#token=new');

    expect(await screen.findByLabelText('New password')).toHaveValue('');
  });

  it('keeps the form after a server problem, still signed in', async () => {
    respond = fail(500, 'INTERNAL', 'Something went wrong');
    const user = userEvent.setup();
    const { store } = renderApp('/reset-password#token=abc', {
      auth: { status: 'signedIn', user: { id: 'u1', role: 'customer' }, accessToken: 't' },
    });

    await submit(user);

    expect(await screen.findByText('Something went wrong')).toHaveAttribute('role', 'alert');
    expect(screen.getByLabelText('New password')).toHaveValue('brand-new-pass');
    expect(store.getState().auth.status).toBe('signedIn');
  });

  it('explains a link without its token', async () => {
    renderApp('/reset-password');
    expect(
      await screen.findByRole('heading', { name: 'This link isn’t complete' }),
    ).toBeInTheDocument();
  });
});
