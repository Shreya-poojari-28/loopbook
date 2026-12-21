import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '@/features/auth/useAuth.js';
import { Spinner } from '@/components/ui/index.js';
import ForbiddenPage from '@/pages/ForbiddenPage.jsx';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { loginPath } from '@/utils/safeNext.js';

function Checking() {
  return (
    <div className="text-muted grid min-h-[40vh] place-items-center">
      <Spinner className="size-6" label="Checking your sign-in" />
    </div>
  );
}

/** Signed-in users only; others go to /login and come back here afterwards. */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <Checking />;
  if (status !== 'signedIn') return <Navigate to={loginPath(location)} replace />;
  return <Outlet />;
}

/**
 * Signed-in users with one of `roles` (wrap in ProtectedRoute first).
 * Others see a friendly "this page is for …" message.
 */
export function RoleRoute({ roles }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role)) return <ForbiddenPage roles={roles} />;
  return <Outlet />;
}

/**
 * Admin area: everyone who isn't a signed-in admin gets the ordinary 404, signed out or
 * not, so /admin looks like it doesn't exist (and never points to /admin/login).
 * The admin pages are lazy-loaded below this guard, so only admins download them.
 */
export function AdminRoute() {
  const { status, user } = useAuth();
  if (status === 'loading') return <Checking />;
  if (user?.role !== 'admin') return <NotFoundPage />;
  return <Outlet />;
}
