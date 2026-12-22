import HomePage from '@/pages/HomePage.jsx';
import PlaceholderPage from '@/pages/PlaceholderPage.jsx';
import { GuestOnlyRoute } from './GuestOnlyRoute.jsx';
import { lazyPage } from './lazyPage.jsx';

// Pages load on their own chunks (sign-in pages carry the form libraries).
const AuthPage = lazyPage(() => import('@/features/auth/AuthPage.jsx'));
const DesignLibraryPage = lazyPage(() => import('@/features/designs/DesignLibraryPage.jsx'));
const DesignPage = lazyPage(() => import('@/features/designs/DesignPage.jsx'));
const AdminLoginPage = lazyPage(() => import('@/features/auth/AdminLoginPage.jsx'));
const ShopPage = lazyPage(() => import('@/features/shops/ShopPage.jsx'));
const TrackPage = lazyPage(() => import('@/features/requests/TrackPage.jsx'));

/** Anyone, signed in or not. */
export const publicRoutes = [
  { index: true, element: <HomePage /> },
  { path: 'designs', element: <DesignLibraryPage /> },
  { path: 'designs/:slug', element: <DesignPage /> },
  {
    element: <GuestOnlyRoute />,
    children: [
      { path: 'login', element: <AuthPage mode="signin" key="signin" /> },
      { path: 'register', element: <AuthPage mode="signup" key="signup" /> },
    ],
  },
  // Not linked from anywhere; see DESIGN.md "Keeping the admin site hidden".
  { path: 'admin/login', element: <AdminLoginPage /> },
  { path: 'c/:handle', element: <ShopPage /> },
  {
    path: 'c/:handle/custom',
    element: <PlaceholderPage title="Request something custom" ticket="FE-20" />,
  },
  { path: 'track/:code', element: <TrackPage /> },
];
