import { Link } from 'react-router';
import { Padlock } from '@/components/art/index.js';
import { Button, EmptyState } from '@/components/ui/index.js';

const WHO = { crocheter: 'crocheters', customer: 'customers' };

/** Shown to signed-in users who open a page meant for another role (never for admin pages). */
export default function ForbiddenPage({ roles = [] }) {
  const who = roles.map((r) => WHO[r]).filter(Boolean);
  return (
    <>
      <title>Not available · Loopbook</title>
      <EmptyState
        as="h1"
        art={<Padlock className="h-28" />}
        title={`This page is for ${who.length ? who.join(' and ') : 'other accounts'}`}
        actions={
          <Button as={Link} to="/designs" variant="primary">
            Browse designs
          </Button>
        }
      >
        You’re signed in with an account that can’t open it. You can keep browsing designs.
      </EmptyState>
    </>
  );
}
