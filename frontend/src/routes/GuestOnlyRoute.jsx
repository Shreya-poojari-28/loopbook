import { Navigate, Outlet, useSearchParams } from 'react-router';
import { Spinner } from '@/components/ui/index.js';
import { homeFor } from '@/features/auth/homeFor.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { safeNext } from '@/utils/safeNext.js';

/** Sign-in pages: people who are already signed in go on to where they were heading. */
export function GuestOnlyRoute() {
  const { status, user, preview } = useAuth();
  const [params] = useSearchParams();
  if (status === 'loading') {
    return (
      <div className="text-muted grid min-h-[40vh] place-items-center">
        <Spinner className="size-6" label="Checking your sign-in" />
      </div>
    );
  }
  if (status === 'signedIn' && !preview) {
    return <Navigate to={safeNext(params.get('next'), homeFor(user.role))} replace />;
  }
  return <Outlet />;
}
