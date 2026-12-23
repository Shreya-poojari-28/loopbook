import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/index.js';
import { API_URL } from '@/utils/env.js';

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

/** Placeholder home (hero, categories and featured designs come with FE-8). */
export default function HomePage() {
  const status = useApiStatus();
  return (
    <section className="grid max-w-xl gap-4 py-10">
      <title>Loopbook · Crochet designs, made for you</title>
      <h1>Loopbook</h1>
      <p className="text-lg text-muted">
        Choose a crocheter, pick a design from their shop, and they make it for you.
      </p>
      <p role="status" className="flex items-center gap-2 text-sm">
        <span aria-hidden="true" className={`size-2.5 rounded-full ${STATUS[status].dot}`} />
        {STATUS[status].text}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button as={Link} to="/crocheters" variant="primary">
          Choose a crocheter
        </Button>
        <Button as={Link} to="/designs">
          Browse designs
        </Button>
      </div>
    </section>
  );
}
