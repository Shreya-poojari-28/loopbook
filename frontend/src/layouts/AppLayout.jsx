import { Outlet, ScrollRestoration } from 'react-router';
import { ThemeToggle } from '@/components/ui/index.js';
import { AppBar } from './appBar/AppBar.jsx';
import { DevPreviewSwitch } from './DevPreviewSwitch.jsx';
import { OfflineNotice } from './OfflineNotice.jsx';
import { ServerWakeNotice } from './ServerWakeNotice.jsx';

/** Shell for every page: app bar, page, footer. */
export default function AppLayout() {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only z-30 rounded-md bg-surface px-3 py-2 font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      {/* The notice hangs just under the app bar, whatever its height (it wraps on phones). */}
      <div className="sticky top-0 z-10">
        <AppBar />
        <OfflineNotice />
        <ServerWakeNotice />
      </div>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-page flex-1 px-4 pt-7 pb-16 outline-none"
      >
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
