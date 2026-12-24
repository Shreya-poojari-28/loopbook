import { Link } from 'react-router';
import { LostInYarn } from '@/components/art/index.js';
import { Button, EmptyState } from '@/components/ui/index.js';

export default function NotFoundPage() {
  return (
    <>
      <title>Page not found · Loopbook</title>
      <EmptyState
        as="h1"
        art={<LostInYarn className="h-40 sm:h-48" />}
        eyebrow="404"
        title="We couldn’t find that page"
        actions={
          <>
            <Button as={Link} to="/designs" variant="primary">
              Browse designs
            </Button>
            <Button as={Link} to="/">
              Go home
            </Button>
          </>
        }
      >
        The link may be old or mistyped. The designs are all in the gallery.
      </EmptyState>
    </>
  );
}
