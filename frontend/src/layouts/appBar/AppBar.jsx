import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAppDispatch } from '@/app/hooks.js';
import { useToast } from '@/components/ui/index.js';
import { setPreviewRole } from '@/features/auth/preview.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { ScallopEdge } from '@/components/art/index.js';
import { AccountMenu } from './AccountMenu.jsx';
import { Logo } from './Logo.jsx';
import { MainNav } from './MainNav.jsx';

/** Sticky top bar: logo, links for the role, and the account menu or "Sign in". */
export function AppBar() {
  const { status, user, preview, signOut } = useAuth();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const [signingOut, setSigningOut] = useState(false);
  const signedIn = status === 'signedIn' && user;

  const handleSignOut = async () => {
    if (preview) {
      setPreviewRole(dispatch, '');
      navigate('/', { replace: true });
      return;
    }
    setSigningOut(true);
    // Leave the page first, so protected pages don't bounce to the sign-in page.
    navigate('/', { replace: true });
    await signOut();
    setSigningOut(false);
    toast('You’re signed out.');
  };

  return (
    <header className="sticky top-0 z-10 bg-surface pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-2 gap-y-1 px-4 py-1.5 sm:gap-x-4">
        <Logo />
        <MainNav role={signedIn ? user.role : 'guest'} />
        {signedIn ? (
          <AccountMenu
            user={user}
            preview={preview}
            onSignOut={handleSignOut}
            signingOut={signingOut}
          />
        ) : (
          status !== 'loading' && (
            <Link
              to="/login"
              className="ml-auto rounded-md px-2.5 py-1.5 text-[15px] font-semibold text-accent sm:ml-0"
            >
              Sign in
            </Link>
          )
        )}
      </div>
      {/* Hangs over the page, so it takes no room. The line under it shows it on cream. */}
      <div className="pointer-events-none absolute inset-x-0 top-full drop-shadow-[0_1.5px_0_var(--line)]">
        <ScallopEdge />
      </div>
    </header>
  );
}
