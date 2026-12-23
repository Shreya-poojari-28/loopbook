// @vitest-environment jsdom
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setRetryDelays } from '@/app/serverWake.js';
import { jsonResponse, renderApp } from '@/test/renderApp.jsx';

let answer;
beforeEach(() => {
  answer = null;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (req) => {
      const { pathname } = new URL(req.url);
      if (pathname === '/api/v1/categories') return jsonResponse(200, { success: true, data: [] });
      if (pathname.startsWith('/api/v1/shops/')) return answer();
      return jsonResponse(404, { success: false, error: { code: 'NOT_FOUND', message: 'Nope' } });
    }),
  );
});

describe('loading and error states', () => {
  it('shows the shop’s shape while it loads', async () => {
    answer = () => new Promise(() => {});
    renderApp('/c/meera-loops');
    expect(await screen.findByRole('status', { name: 'Loading the shop' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('says the server is waking up, and tries again on request', async () => {
    setRetryDelays([0]);
    let tries = 0;
    answer = () => {
      tries += 1;
      return tries <= 2
        ? new Response('<html>Bad gateway</html>', { status: 502 })
        : jsonResponse(404, {
            success: false,
            error: { code: 'NOT_FOUND', message: 'Shop not found' },
          });
    };
    renderApp('/c/meera-loops');
    expect(
      await screen.findByText(
        'The server is still waking up. It can take up to a minute: try again in a moment.',
      ),
    ).toBeInTheDocument();
    expect(tries).toBe(2);

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(
      await screen.findByRole('heading', { name: 'We couldn’t find that page' }),
    ).toBeInTheDocument();
  });
});
