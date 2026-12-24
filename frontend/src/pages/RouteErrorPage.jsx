import { isRouteErrorResponse, Link, useRouteError } from 'react-router';
import { DroppedStitch } from '@/components/art/index.js';
import { Button, EmptyState } from '@/components/ui/index.js';
import NotFoundPage from './NotFoundPage.jsx';

/** Catches errors thrown while loading or rendering a route (e.g. a lazy chunk that failed). */
export default function RouteErrorPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFoundPage />;
  if (import.meta.env.DEV) console.error(error);
  return (
    <>
      <title>Something went wrong · Loopbook</title>
      <EmptyState
        as="h1"
        art={<DroppedStitch className="h-28 sm:h-32" />}
        title="Something went wrong"
        actions={
          <>
            <Button variant="primary" onClick={() => window.location.reload()}>
              Try again
            </Button>
            <Button as={Link} to="/">
              Go home
            </Button>
          </>
        }
      >
        We dropped a stitch. Trying again reloads the page, and also fetches the new version if the
        site was just updated.
      </EmptyState>
    </>
  );
}
