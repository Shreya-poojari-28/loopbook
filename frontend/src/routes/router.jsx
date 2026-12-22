import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router';
import { ROLES } from '@/features/auth/roles.js';
import AppLayout from '@/layouts/AppLayout.jsx';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import RouteErrorPage from '@/pages/RouteErrorPage.jsx';
import { adminRoutes } from './adminRoutes.jsx';
import { crocheterRoutes, makerRoutes } from './crocheterRoutes.jsx';
import { signedInRoutes } from './customerRoutes.jsx';
import { AdminRoute, ProtectedRoute, RoleRoute } from './guards.jsx';
import { publicRoutes } from './publicRoutes.jsx';

// Dev-only component preview; left out of production builds.
const UiKitPage = import.meta.env.DEV ? lazy(() => import('@/pages/UiKitPage.jsx')) : null;

export const routes = [
  {
    element: <AppLayout />,
    children: [
      {
        // Errors show inside the layout, so the header and footer stay.
        errorElement: <RouteErrorPage />,
        children: [
          ...publicRoutes,
          {
            element: <ProtectedRoute />,
            children: [
              ...signedInRoutes,
              {
                element: <RoleRoute roles={[ROLES.crocheter, ROLES.admin]} />,
                children: makerRoutes,
              },
              {
                element: <RoleRoute roles={[ROLES.crocheter]} />,
                children: crocheterRoutes,
              },
            ],
          },
          { path: 'admin', element: <AdminRoute />, children: adminRoutes },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  ...(UiKitPage
    ? [
        {
          path: '/ui',
          element: (
            <Suspense fallback={null}>
              <UiKitPage />
            </Suspense>
          ),
        },
      ]
    : []),
];

export function createAppRouter() {
  return createBrowserRouter(routes);
}
