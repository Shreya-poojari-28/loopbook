import { Link, Outlet, ScrollRestoration } from 'react-router';
import { ThemeToggle } from '@/components/ui/index.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { DevPreviewSwitch } from './DevPreviewSwitch.jsx';

/** Shell for every page. The real app bar with role-based nav comes in FE-7. */
export default function AppLayout() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-line bg-surface sticky top-0 z-10 border-b">
        <div className="max-w-page mx-auto flex flex-wrap items-center gap-4 px-4 py-2.5">
          <Link to="/" className="font-display text-ink text-xl font-bold no-underline">
            Loopbook
          </Link>
          <nav aria-label="Main" className="flex flex-1 gap-1 text-[15px]">
            <Link to="/designs" className="text-muted rounded-md px-2.5 py-1.5 font-medium">
              Designs
            </Link>
          </nav>
          {user ? (
            <span className="text-muted text-[13px]">{user.name}</span>
          ) : (
            <Link to="/login" className="text-accent text-[15px] font-medium">
              Sign in
            </Link>
          )}
        </div>
      </header>
      <main className="max-w-page mx-auto w-full flex-1 px-4 pt-7 pb-16">
        <Outlet />
      </main>
      <footer className="border-line border-t">
        <div className="max-w-page mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-4">
          <ThemeToggle />
          <DevPreviewSwitch />
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}
