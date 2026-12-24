// @vitest-environment jsdom
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';
import { expectNoA11yViolations } from '@/test/axe.js';

let fetchMock;
let bodies;
const requestBody = (i = 0) => JSON.parse(bodies[i] || 'null');
const lastPath = () => new URL(fetchMock.mock.lastCall[0].url).pathname;

beforeEach(() => {
  bodies = [];
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  // fetchBaseQuery reads the body from a Request; keep a copy we can inspect.
  fetchMock.mockImplementation(async (req) => {
    bodies.push(await req.clone().text());
    return fetchMock.responder(req);
  });
});

const respond = (fn) => {
  fetchMock.responder = fn;
};

describe('sign in', () => {
  it('checks the fields before sending anything', async () => {
    const user = userEvent.setup();
    renderApp('/login');

    await user.click(await screen.findByRole('button', { name: 'Sign in as customer' }));

    expect(await screen.findByText('Enter your email address')).toBeInTheDocument();
    expect(screen.getByText('Enter your password')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(fetchMock).not.toHaveBeenCalled();
    await expectNoA11yViolations();
  });

  it('signs in and goes back to the page from ?next=', async () => {
    respond(() =>
      jsonResponse(200, {
        success: true,
        data: { user: { id: 'u1', name: 'Meera', role: 'crocheter' }, accessToken: 't' },
      }),
    );
    const user = userEvent.setup();
    const { router, store } = renderApp('/login?next=%2Fshop%2Fsettings');

    await user.type(await screen.findByLabelText('Email'), '  Meera@Example.com ');
    await user.type(screen.getByLabelText('Password'), 'secret-pass');
    await user.click(screen.getByLabelText('Keep me signed in')); // turn it off
    await user.click(screen.getByRole('button', { name: 'Sign in as customer' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/shop/settings'));
    expect(lastPath()).toBe('/api/v1/auth/login');
    expect(requestBody()).toEqual({
      email: 'Meera@Example.com',
      password: 'secret-pass',
      remember: false,
    });
    expect(store.getState().auth).toMatchObject({ status: 'signedIn', accessToken: 't' });
  });

  it('ignores a ?next= that points to another site', async () => {
    respond(() =>
      jsonResponse(200, {
        success: true,
        data: { user: { id: 'u1', name: 'Asha', role: 'customer' }, accessToken: 't' },
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp('/login?next=%2F%2Fevil.example');

    await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'secret-pass');
    await user.click(screen.getByRole('button', { name: 'Sign in as customer' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/designs'));
  });

  it('shows the server’s message for a wrong password', async () => {
    respond(() =>
      jsonResponse(401, {
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is wrong' },
      }),
    );
    const user = userEvent.setup();
    renderApp('/login');

    await user.type(await screen.findByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'nope-nope');
    await user.click(screen.getByRole('button', { name: 'Sign in as customer' }));

    expect(await screen.findByText('Email or password is wrong')).toHaveAttribute('role', 'alert');
  });

  it('offers "Continue without an account" to customers only', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/login');

    expect(
      await screen.findByRole('button', { name: 'Continue without an account' }),
    ).toBeVisible();
    await user.click(screen.getByRole('radio', { name: /Crocheter/ }));

    expect(router.state.location.search).toBe('?as=crocheter');
    expect(screen.getByRole('button', { name: 'Sign in as crocheter' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Continue without an account' })).toBeNull();
  });

  it('sends people who are already signed in on their way', async () => {
    const { router } = renderApp('/login', {
      auth: { status: 'signedIn', user: { id: 'u1', role: 'crocheter' }, accessToken: 't' },
    });
    await waitFor(() => expect(router.state.location.pathname).toBe('/inbox'));
  });
});

describe('the drawings', () => {
  it('are hidden from screen readers and leave the role choices their names', async () => {
    renderApp('/login?as=crocheter');
    expect(await screen.findByRole('radio', { name: 'Crocheter I make and sell' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Customer I want something made' })).not.toBeChecked();
    expect(screen.queryByRole('img')).toBeNull();
  });
});

describe('sign up', () => {
  it('creates a crocheter account from ?as=crocheter', async () => {
    respond(() =>
      jsonResponse(201, {
        success: true,
        data: { user: { id: 'u2', name: 'Priya’s Loops', role: 'crocheter' }, accessToken: 't' },
      }),
    );
    const user = userEvent.setup();
    const { router } = renderApp('/register?as=crocheter');

    await user.type(await screen.findByLabelText('Your name or shop name'), 'Priya’s Loops');
    await user.type(screen.getByLabelText('Email'), 'priya@example.com');
    await user.type(screen.getByLabelText('Password'), 'long-enough');
    await user.click(screen.getByRole('button', { name: 'Create my shop' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/inbox'));
    expect(requestBody()).toMatchObject({
      role: 'crocheter',
      name: 'Priya’s Loops',
      remember: true,
    });
  });

  it('puts "email already registered" under the email field', async () => {
    respond(() =>
      jsonResponse(409, {
        success: false,
        error: {
          code: 'CONFLICT',
          message: 'An account with this email already exists',
          fields: { email: 'is already registered' },
        },
      }),
    );
    const user = userEvent.setup();
    renderApp('/register');

    await user.type(await screen.findByLabelText('Your name'), 'Asha');
    await user.type(screen.getByLabelText('Email'), 'asha@example.com');
    await user.type(screen.getByLabelText('Password'), 'long-enough');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(
      await screen.findByText('An account with this email already exists.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByText('An account with this email already exists')).toBeNull();
  });

  it('asks for at least 8 characters', async () => {
    const user = userEvent.setup();
    renderApp('/register');

    await user.type(await screen.findByLabelText('Password'), 'short');
    await user.tab();

    expect(await screen.findByText('Use at least 8 characters')).toBeInTheDocument();
  });
});
