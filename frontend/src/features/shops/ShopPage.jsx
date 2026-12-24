import { Link, useParams } from 'react-router';
import { Alert, Button, Chip, LoadError, LoadingShape, Skeleton } from '@/components/ui/index.js';
import { DesignCard, DesignCardSkeleton } from '@/features/designs/DesignCard.jsx';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { formatRupees } from '@/utils/money.js';
import { useGetShopQuery } from './shopsApi.js';

const firstName = (name) => name.replace(/[’']s\b.*$/, '').split(/\s+/)[0] || name;

function ShopHeader({ shop }) {
  const count = shop.designs.length;
  return (
    <section className="mb-6 grid items-center gap-4 rounded-panel border border-line bg-surface p-5 sm:grid-cols-[auto_1fr_auto]">
      <div
        aria-hidden="true"
        className="grid size-[76px] place-items-center rounded-full bg-yarn-yellow font-display text-[1.8rem] font-semibold text-yarn-ink"
      >
        {shop.displayName.trim()[0]?.toUpperCase()}
      </div>
      <div className="grid min-w-0 gap-1">
        <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">
          Crochet shop{shop.city && ` · ${shop.city}`}
        </p>
        <h1 className="text-[clamp(1.6rem,3.5vw,2.2rem)]">{shop.displayName}</h1>
        {shop.bio && <p className="max-w-[60ch] text-[14.5px] text-muted">{shop.bio}</p>}
      </div>
      <ul aria-label="About this shop" className="flex flex-wrap gap-2">
        {shop.instagram && (
          <li>
            <Chip
              as="a"
              href={`https://www.instagram.com/${encodeURIComponent(shop.instagram)}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="no-underline hover:brightness-95"
            >
              @{shop.instagram}
            </Chip>
          </li>
        )}
        <li>
          <Chip>
            {count} {count === 1 ? 'design' : 'designs'}
          </Chip>
        </li>
        {shop.custom.accepting && (
          <li>
            <Chip tone="info">Takes custom orders</Chip>
          </li>
        )}
      </ul>
    </section>
  );
}

function HowItWorks({ maker, custom }) {
  const steps = [
    [
      custom ? 'Pick a design, or ask for your own' : 'Pick a design',
      custom
        ? 'Choose a piece, or send photos of what you’d like.'
        : 'Choose a piece and the colour and size you want.',
    ],
    ['Send a request', `No account needed. It goes straight to ${maker}.`],
    ['Chat and pay directly', `Confirm the details and pay ${maker} on WhatsApp or Instagram.`],
  ];
  return (
    <section aria-labelledby="how" className="mb-7">
      <h2 id="how" className="sr-only">
        How ordering works
      </h2>
      <ol className="grid gap-3 sm:grid-cols-3">
        {steps.map(([title, text], i) => (
          <li key={title} className="grid gap-0.5 rounded-card bg-sunk px-3.5 py-3 text-[13.5px]">
            <span className="font-display text-[1rem] font-semibold">
              <span className="text-accent">{i + 1}.</span> {title}
            </span>
            <span className="text-muted">{text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function CustomCard({ handle, maker, custom }) {
  return (
    <Link
      to={`/c/${encodeURIComponent(handle)}/custom`}
      className="grid min-h-[240px] place-content-center justify-items-center gap-2 rounded-card border-2 border-dashed border-line bg-surface p-6 text-center text-ink no-underline hover:border-accent focus-visible:border-accent"
    >
      <span
        aria-hidden="true"
        className="grid size-[52px] place-items-center rounded-full bg-accent-soft font-display text-[28px] text-accent"
      >
        +
      </span>
      <h3 className="text-[1.05rem]">Request something custom</h3>
      <p className="max-w-[28ch] text-[13.5px] text-muted">
        {custom.note ?? `Share reference photos and ${maker} will make it for you.`}
      </p>
      {custom.startingPrice != null && (
        <span className="font-display font-semibold tabular-nums">
          from {formatRupees(custom.startingPrice)}
        </span>
      )}
    </Link>
  );
}

/** /c/:handle: a crocheter's shop, the link from their Instagram bio. Public, no login. */
/** The shop's shape while it loads: header, then design cards. */
function ShopSkeleton() {
  return (
    <LoadingShape label="Loading the shop" className="grid gap-8">
      <div className="flex items-center gap-4">
        <Skeleton className="size-[76px] rounded-full" />
        <span className="grid flex-1 gap-2">
          <Skeleton className="h-7 w-56 max-w-full" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px]">
        {Array.from({ length: 4 }, (_, i) => (
          <DesignCardSkeleton key={i} />
        ))}
      </div>
    </LoadingShape>
  );
}

export default function ShopPage() {
  const { handle } = useParams();
  const { data: shop, isLoading, isError, error, refetch } = useGetShopQuery(handle);

  if (isLoading) return <ShopSkeleton />;
  if (isError && error?.status === 404) return <NotFoundPage />;
  if (isError) {
    return <LoadError error={error} onRetry={refetch} fallback={'Couldn’t load this shop.'} />;
  }

  const maker = firstName(shop.displayName);
  const empty = shop.designs.length === 0;

  return (
    <>
      <title>{`${shop.displayName} · Loopbook`}</title>
      {shop.bio && <meta name="description" content={shop.bio.slice(0, 160)} />}
      <ShopHeader shop={shop} />
      <HowItWorks maker={maker} custom={shop.custom.accepting} />

      <section aria-labelledby="designs">
        <h2 id="designs" className="mb-3 text-[1.25rem]">
          Designs
        </h2>
        {empty && !shop.custom.accepting ? (
          <p className="rounded-card border border-dashed border-line px-4 py-12 text-center text-muted">
            {shop.displayName} hasn’t added any designs yet. Check back soon.
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px]">
            {shop.designs.map((d, i) => (
              <li key={d.id} className="grid">
                <DesignCard
                  design={d}
                  eager={i < 4}
                  offer={{ price: d.price, deliveryDays: d.deliveryDays }}
                  shopHandle={shop.handle}
                />
              </li>
            ))}
            {shop.custom.accepting && (
              <li className="grid">
                <CustomCard handle={shop.handle} maker={maker} custom={shop.custom} />
              </li>
            )}
          </ul>
        )}
      </section>
    </>
  );
}
