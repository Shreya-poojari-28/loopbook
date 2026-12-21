import { Link, Outlet, ScrollRestoration } from 'react-router';
import { ThemeToggle } from '@/components/ui/index.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { DevPreviewSwitch } from './DevPreviewSwitch.jsx';

/** Shell for every page. The real app bar with role-based nav comes in FE-7. */
export default function AppLayout() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-surface">
        <div className="mx-auto flex max-w-page flex-wrap items-center gap-4 px-4 py-2.5">
          <Link to="/" className="font-display text-xl font-bold text-ink no-underline">
            Loopbook
          </Link>
          <nav aria-label="Main" className="flex flex-1 gap-1 text-[15px]">
            <Link to="/designs" className="rounded-md px-2.5 py-1.5 font-medium text-muted">
              Designs
            </Link>
          </nav>
          {user ? (
            <span className="text-[13px] text-muted">{user.name}</span>
          ) : (
            <Link to="/login" className="text-[15px] font-medium text-accent">
              Sign in
            </Link>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-page flex-1 px-4 pt-7 pb-16">
        <Outlet />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-3 px-4 py-4">
          <ThemeToggle />
          <DevPreviewSwitch />
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
