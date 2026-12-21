import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { makeStore } from '@/app/store.js';
import { ToastProvider } from '@/components/ui/index.js';
import { routes } from '@/routes/router.jsx';

/** Renders the real routes at `path` with a fresh store (signed out unless `auth` is given). */
export function renderApp(path, { auth = { status: 'signedOut' } } = {}) {
  const store = makeStore({
    auth: { status: 'signedOut', user: null, accessToken: null, preview: false, ...auth },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const utils = render(
    <Provider store={store}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </Provider>,
  );
  return { ...utils, store, router };
}

export const jsonResponse = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
