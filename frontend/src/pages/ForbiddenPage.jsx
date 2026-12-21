import { Link } from 'react-router';
import { Button } from '@/components/ui/index.js';

const WHO = { crocheter: 'crocheters', customer: 'customers' };

/** Shown to signed-in users who open a page meant for another role (never for admin pages). */
export default function ForbiddenPage({ roles = [] }) {
  const who = roles.map((r) => WHO[r]).filter(Boolean);
  return (
    <section className="grid justify-items-start gap-3 py-10">
      <title>Not available · Loopbook</title>
      <h1>This page is for {who.length ? who.join(' and ') : 'other accounts'}</h1>
      <p className="max-w-[52ch] text-muted">
        You’re signed in with an account that can’t open it. You can keep browsing designs.
      </p>
      <Button as={Link} to="/designs" variant="primary">
        Browse designs
      </Button>
    </section>
  );
}
