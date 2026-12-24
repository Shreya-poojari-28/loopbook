import { useState } from 'react';
import { PriceTag } from '@/components/art/index.js';
import { Button } from '@/components/ui/index.js';
import { formatRupees } from '@/utils/money.js';
import { RequestDialog } from './RequestDialog.jsx';
import { firstName } from './trackingText.js';

/** On a design opened from a shop: that crocheter's price and the request button. */
export function ShopOffer({ shop, offer, design }) {
  const [open, setOpen] = useState(false);
  const maker = firstName(shop.displayName);
  const days = offer.deliveryDays;
  return (
    <PriceTag as="section" aria-labelledby="shop-offer" className="grid gap-3">
      <h2
        id="shop-offer"
        tabIndex={-1}
        className="scroll-mt-44 text-xs font-semibold tracking-[.08em] text-muted uppercase"
      >
        Made to order by {shop.displayName}
      </h2>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span className="font-display text-[2rem] leading-none font-semibold tabular-nums">
          {formatRupees(offer.price)}
        </span>
        <span className="text-muted">
          · ready in about {days} {days === 1 ? 'day' : 'days'}
        </span>
      </p>
      <div className="grid sm:block">
        <Button variant="primary" onClick={() => setOpen(true)}>
          Request this design
        </Button>
      </div>
      <p className="text-[13.5px] text-muted">
        You won’t pay on this site. {maker} confirms the details with you on WhatsApp or Instagram
        and shares how to pay.
      </p>
      {open && (
        <RequestDialog shop={shop} offer={offer} design={design} onClose={() => setOpen(false)} />
      )}
    </PriceTag>
  );
}
