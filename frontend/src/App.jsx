import { useEffect, useState } from 'react';
import { API_URL } from '@/utils/env.js';

const STATUS_TEXT = {
  checking: 'Checking the API…',
  ok: 'API connected',
  down: 'Can’t reach the API',
};

/** Placeholder home until the router and pages arrive (FE-3); shows the API connection. */
export default function App() {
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

  return (
    <main className="mx-auto flex min-h-svh max-w-xl flex-col justify-center gap-4 px-6">
      <h1 className="font-display text-4xl font-bold">Loopbook</h1>
      <p className="text-lg text-[#6B6582] dark:text-[#A49DBB]">
        Pick a crochet design, send a request, and a crocheter makes it for you.
      </p>
      <p role="status" className="flex items-center gap-2 text-sm">
        <span
          aria-hidden="true"
          className={`size-2.5 rounded-full ${
            status === 'ok' ? 'bg-[#2F7D6D]' : status === 'down' ? 'bg-[#B4443C]' : 'bg-[#B7791F]'
          }`}
        />
        {STATUS_TEXT[status]}
      </p>
    </main>
  );
}
