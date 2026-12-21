import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { Button } from '@/components/ui/index.js';
import NotFoundPage from './NotFoundPage.jsx';

/** Catches errors thrown while loading or rendering a route (e.g. a lazy chunk that failed). */
export default function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  if (import.meta.env.DEV) console.error(error);
  return (
    <section className="grid justify-items-start gap-3 py-10">
      <title>Something went wrong · Loopbook</title>
      <h1>Something went wrong</h1>
      <p className="max-w-[52ch] text-muted">
        Try reloading the page. If you just updated the site, reloading also fetches the new
        version.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => window.location.reload()}>
          Reload
        </Button>
        <Button as={Link} to="/">
          Go home
        </Button>
      </div>
    </section>
  );
}
