import HomePage from '@/pages/home/HomePage.jsx';
import { GuestOnlyRoute } from './GuestOnlyRoute.jsx';
import { lazyPage } from './lazyPage.jsx';

// Pages load on their own chunks (sign-in pages carry the form libraries).
const AuthPage = lazyPage(() => import('@/features/auth/AuthPage.jsx'));
const ForgotPasswordPage = lazyPage(() => import('@/features/auth/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazyPage(() => import('@/features/auth/ResetPasswordPage.jsx'));
const DesignLibraryPage = lazyPage(() => import('@/features/designs/DesignLibraryPage.jsx'));
const DesignPage = lazyPage(() => import('@/features/designs/DesignPage.jsx'));
const AdminLoginPage = lazyPage(() => import('@/features/auth/AdminLoginPage.jsx'));
const CrocheterListPage = lazyPage(() => import('@/features/shops/CrocheterListPage.jsx'));
const ShopPage = lazyPage(() => import('@/features/shops/ShopPage.jsx'));
const TrackPage = lazyPage(() => import('@/features/requests/TrackPage.jsx'));
const CustomRequestPage = lazyPage(() => import('@/features/requests/CustomRequestPage.jsx'));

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
  // Signed-in people can open these too, e.g. from the email on another device.
  { path: 'forgot-password', element: <ForgotPasswordPage /> },
  { path: 'reset-password', element: <ResetPasswordPage /> },
  // Not linked from anywhere; see DESIGN.md "Keeping the admin site hidden".
  { path: 'admin/login', element: <AdminLoginPage /> },
  { path: 'crocheters', element: <CrocheterListPage /> },
  { path: 'c/:handle', element: <ShopPage /> },
  { path: 'c/:handle/custom', element: <CustomRequestPage /> },
  { path: 'track/:code', element: <TrackPage /> },
];
