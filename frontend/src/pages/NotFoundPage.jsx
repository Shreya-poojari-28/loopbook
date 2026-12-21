import { Link } from 'react-router';
import { Button } from '@/components/ui/index.js';

export default function NotFoundPage() {
  return (
    <section className="grid justify-items-start gap-3 py-10">
      <title>Page not found · Loopbook</title>
      <p className="text-muted text-xs font-semibold tracking-[.08em] uppercase">404</p>
      <h1>We couldn’t find that page</h1>
      <p className="text-muted max-w-[52ch]">
        The link may be old or mistyped. The designs are all in the gallery.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button as={Link} to="/designs" variant="primary">
          Browse designs
        </Button>
        <Button as={Link} to="/">
          Go home
        </Button>
      </div>
    </section>
  );
}
