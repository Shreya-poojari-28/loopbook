import { lazy, Suspense, useEffect, useState } from 'react';
import { ThemeToggle } from '@/components/ui/index.js';
import { API_URL } from '@/utils/env.js';

// Dev-only component preview at /ui; left out of production builds.
const UiKitPage = import.meta.env.DEV ? lazy(() => import('@/pages/UiKitPage.jsx')) : null;

const STATUS = {
  checking: { text: 'Checking the API…', dot: 'bg-warn' },
  ok: { text: 'API connected', dot: 'bg-accent' },
  down: { text: 'Can’t reach the API', dot: 'bg-bad' },
};

function useApiStatus() {
  const [status, setStatus] = useState('checking');
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API_URL}/health`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.statusText))))
      .then((body) => setStatus(body?.data?.status === 'ok' ? 'ok' : 'down'))
      .catch((err) => {
        if (err.name !== 'AbortError') setStatus('down');
      });
    return () => controller.abort();
  }, []);
  return status;
}

/** Placeholder home until the router and pages arrive (FE-3). */
export default function App() {
  const status = useApiStatus();

  if (UiKitPage && window.location.pathname === '/ui') {
    return (
      <Suspense fallback={null}>
        <UiKitPage />
      </Suspense>
    );
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="text-4xl">Loopbook</h1>
      <p className="text-muted text-lg">
        Pick a crochet design, send a request, and a crocheter makes it for you.
      </p>
      <p role="status" className="flex items-center gap-2 text-sm">
        <span aria-hidden="true" className={`size-2.5 rounded-full ${STATUS[status].dot}`} />
        {STATUS[status].text}
      </p>
      <ThemeToggle className="self-start" />
    </main>
  );
}
