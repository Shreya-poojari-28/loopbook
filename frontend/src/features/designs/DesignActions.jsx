import { useState } from 'react';
import { Link } from 'react-router';
import { Button, useToast } from '@/components/ui/index.js';

function CopyLinkButton() {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split('?')[0]);
      setCopied(true);
      toast('Link copied');
    } catch {
      toast('Couldn’t copy the link. Copy it from the address bar instead.', { tone: 'error' });
    }
  };
  return <Button onClick={copy}>{copied ? 'Link copied' : 'Copy link'}</Button>;
}

/**
 * What the viewer can do with a design:
 * - crocheters: open the make kit (unless the pattern is private) and offer it in their shop;
 *   the maker of an original edits it instead
 * - admins: edit library designs (or review originals) and open any make kit
 * - customers and guests: designs are ordered from a crocheter's shop link, so explain that
 */
export function DesignActions({ design, user }) {
  const role = user?.role;
  const isOwner = Boolean(user && design.original?.id === user.id);
  const kitLocked = design.kit?.private && !isOwner;

  if (role === 'crocheter') {
    return (
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-2">
          {kitLocked ? (
            <Button disabled variant="primary">
              Make kit is private
            </Button>
          ) : (
            <Button as={Link} to={`/designs/${design.slug}/kit`} variant="primary">
              Open make kit
            </Button>
          )}
          {isOwner ? (
            <Button as={Link} to={`/shop/designs/${design.id}/edit`}>
              Edit my design
            </Button>
          ) : (
            <Button as={Link} to="/shop/settings">
              Offer in my shop
            </Button>
          )}
        </div>
        {kitLocked && (
          <p className="text-[13.5px] text-muted">
            This is {design.original?.name ?? 'another crocheter'}’s own design and they keep the
            pattern to themselves.
          </p>
        )}
      </div>
    );
  }

  if (role === 'admin') {
    return (
      <div className="flex flex-wrap gap-2">
        {design.original ? (
          <Button as={Link} to="/admin/reviews" variant="primary">
            Go to reviews
          </Button>
        ) : (
          <Button as={Link} to={`/admin/designs/${design.id}/edit`} variant="primary">
            Edit design
          </Button>
        )}
        <Button as={Link} to={`/designs/${design.slug}/kit`}>
          Open make kit
        </Button>
        <CopyLinkButton />
      </div>
    );
  }

  return (
    <div className="grid gap-3 rounded-card border border-line bg-sunk p-4">
      <p className="font-medium">Want this made for you?</p>
      <p className="text-[14px] text-muted">
        Crocheters offer designs in their own shops. Open your crocheter’s shop link (it’s often in
        their Instagram bio) to request it, then you’ll agree the details and payment with them
        directly. You won’t pay on this site.
      </p>
      <div className="flex flex-wrap gap-2">
        <CopyLinkButton />
        {!user && (
          <Button as={Link} to="/register?as=crocheter" variant="ghost">
            I crochet: open a shop
          </Button>
        )}
      </div>
    </div>
  );
}
