import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAppDispatch } from '@/app/hooks.js';
import { useToast } from '@/components/ui/index.js';
import { setPreviewRole } from '@/features/auth/preview.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { AccountMenu } from './AccountMenu.jsx';
import { MainNav } from './MainNav.jsx';

function Logo() {
  return (
    <Link
      to="/"
      className="flex items-center gap-2 font-display text-xl font-semibold text-ink no-underline"
    >
      <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" className="text-accent">
        <circle cx="13" cy="13" r="10" fill="none" stroke="currentColor" strokeWidth="3" />
        <path
          d="M6 10c4 2 10 2 14 0M6 16c4-2 10-2 14 0"
          stroke="currentColor"
          strokeWidth="2"
          fill="none"
        />
      </svg>
      Loopbook
    </Link>
  );
}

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
    <header className="sticky top-0 z-10 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2">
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
    </header>
  );
}
