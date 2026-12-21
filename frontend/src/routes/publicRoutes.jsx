import HomePage from '@/pages/HomePage.jsx';
import { GuestOnlyRoute } from './GuestOnlyRoute.jsx';
import { lazyPage } from './lazyPage.jsx';

// Sign-in pages carry the form libraries, so they load on their own.
const AuthPage = lazyPage(() => import('@/features/auth/AuthPage.jsx'));
const DesignLibraryPage = lazyPage(() => import('@/features/designs/DesignLibraryPage.jsx'));
const AdminLoginPage = lazyPage(() => import('@/features/auth/AdminLoginPage.jsx'));
import PlaceholderPage from '@/pages/PlaceholderPage.jsx';

/** Anyone, signed in or not. */
export const publicRoutes = [
  { index: true, element: <HomePage /> },
  { path: 'designs', element: <DesignLibraryPage /> },
  { path: 'designs/:slug', element: <PlaceholderPage title="Design" ticket="FE-9" /> },
  {
    element: <GuestOnlyRoute />,
    children: [
      { path: 'login', element: <AuthPage mode="signin" key="signin" /> },
      { path: 'register', element: <AuthPage mode="signup" key="signup" /> },
    ],
  },
  // Not linked from anywhere; see DESIGN.md "Keeping the admin site hidden".
  { path: 'admin/login', element: <AdminLoginPage /> },
  { path: 'c/:handle', element: <PlaceholderPage title="Shop" ticket="FE-17" /> },
  {
    path: 'c/:handle/custom',
    element: <PlaceholderPage title="Request something custom" ticket="FE-20" />,
  },
  { path: 'track/:code', element: <PlaceholderPage title="Your request" ticket="FE-19" /> },
];
