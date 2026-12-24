import { Navigate, Outlet, useSearchParams } from 'react-router';
import { Loading } from '@/components/ui/index.js';
import { homeFor } from '@/features/auth/homeFor.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { safeNext } from '@/utils/safeNext.js';

/** Sign-in pages: people who are already signed in go on to where they were heading. */
export function GuestOnlyRoute() {
  const { status, user, preview } = useAuth();
  const [params] = useSearchParams();
  if (status === 'loading') {
    return <Loading label="Checking your sign-in" className="min-h-[40vh]" />;
  }
  if (status === 'signedIn' && !preview) {
    return <Navigate to={safeNext(params.get('next'), homeFor(user.role))} replace />;
  }
  return <Outlet />;
}
