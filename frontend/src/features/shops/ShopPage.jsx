import { Link, useParams } from 'react-router';
import {
  Awning,
  BlankLabel,
  ChatBubbles,
  EmptyBasket,
  GrannySquare,
  Letter,
  Mascot,
  ScallopEdge,
  YarnAvatar,
  YarnSteps,
} from '@/components/art/index.js';
import { YARN_TINTS, yarnFor } from '@/components/art/yarnColors.js';
import { LoadError, LoadingShape, Skeleton } from '@/components/ui/index.js';
import { DesignCard, DesignCardSkeleton } from '@/features/designs/DesignCard.jsx';
import { firstName } from '@/features/requests/trackingText.js';
import NotFoundPage from '@/pages/NotFoundPage.jsx';
import { formatRupees } from '@/utils/money.js';
import { useGetShopQuery } from './shopsApi.js';

const TAG =
  'inline-flex items-center rounded-full border border-stitch bg-surface px-3 py-1 text-[13px] font-semibold text-ink';

/** The shop front: awning, yarn ball and wall in the shop's own colour. */
function ShopBanner({ shop, color }) {
  const count = shop.designs.length;
  const tint = YARN_TINTS[color];
  return (
    <div className="mb-7">
      <Awning color={color} className="relative h-9 sm:h-12" />
      <section
        className={`-mt-4 grid justify-items-center gap-x-6 gap-y-3 bg-stitches px-4 pt-9 pb-4 text-center sm:-mt-5 sm:grid-cols-[auto_1fr] sm:justify-items-start sm:px-8 sm:pt-12 sm:text-left ${tint.bg}`}
      >
        <YarnAvatar
          name={shop.displayName}
          seed={shop.handle}
          className="size-22 text-[2.2rem] sm:row-span-2 sm:size-32 sm:text-[3.2rem] [&_svg]:stroke-[3px] [&_svg_*]:[vector-effect:non-scaling-stroke]"
        />
        <div className="grid min-w-0 content-end gap-1">
          <p className="text-xs font-semibold tracking-[.08em] text-muted uppercase">
            Crochet shop{shop.city && ` · ${shop.city}`}
          </p>
          <h1 className="wrap-anywhere">{shop.displayName}</h1>
        </div>
        <div className="grid min-w-0 content-start justify-items-center gap-3 sm:justify-items-start">
          {shop.bio && (
            <p className="flex max-w-[60ch] items-start gap-2.5 rounded-l-2xl rounded-r-md border border-stitch bg-surface py-2.5 pr-4 pl-3 text-left text-[14.5px]">
              <span
                aria-hidden="true"
                className="mt-1.5 size-2.5 shrink-0 rounded-full border border-stitch bg-bg"
              />
              <span className="min-w-0 wrap-anywhere whitespace-pre-line">{shop.bio}</span>
            </p>
          )}
          <ul
            aria-label="About this shop"
            className="flex flex-wrap justify-center gap-2 sm:justify-start"
          >
            {shop.instagram && (
              <li>
                <a
                  href={`https://www.instagram.com/${encodeURIComponent(shop.instagram)}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${TAG} no-underline hover:border-accent hover:text-accent`}
                >
                  @{shop.instagram}
                </a>
              </li>
            )}
            <li className={TAG}>
              {count} {count === 1 ? 'design' : 'designs'}
            </li>
            {shop.custom.accepting && <li className={TAG}>Takes custom orders</li>}
          </ul>
        </div>
      </section>
      <ScallopEdge className={tint.text} />
    </div>
  );
}

function HowItWorks({ maker, custom, color }) {
  const tint = YARN_TINTS[color].bg;
  const steps = [
    {
      title: custom ? 'Pick a design, or ask for your own' : 'Pick a design',
      text: custom
        ? 'Choose a piece, or send photos of what you’d like.'
        : 'Choose a piece and the colour and size you want.',
      drawing: <GrannySquare className="h-10 sm:h-14" />,
      tint,
    },
    {
      title: 'Send a request',
      text: `No account needed. It goes straight to ${maker}.`,
      drawing: <Letter className="h-9 sm:h-12" />,
      tint,
    },
    {
      title: 'Chat and pay directly',
      text: `Confirm the details and pay ${maker} on WhatsApp or Instagram.`,
      drawing: <ChatBubbles className="h-9 sm:h-13" />,
      tint,
    },
  ];
  return (
    <section aria-labelledby="how" className="order-last mt-9 sm:order-none sm:mt-0 sm:mb-8">
      <h2 id="how" className="mb-4 text-[1.25rem] sm:sr-only">
        How ordering works
      </h2>
      <YarnSteps steps={steps} color={color} small />
    </section>
  );
}

/** A label nobody has written on yet: the customer's own idea. */
function CustomCard({ handle, maker, custom, color }) {
  return (
    <Link
      to={`/c/${encodeURIComponent(handle)}/custom`}
      className="stitched grid min-h-[240px] place-content-center justify-items-center gap-2 rounded-card border border-stitch bg-butter p-6 text-center text-ink no-underline transition hover:border-accent hover:shadow-lift focus-visible:border-accent motion-safe:hover:-translate-y-0.5"
    >
      <BlankLabel color={color} className="h-24" />
      <h3 className="text-[1.1rem] font-semibold">Request something custom</h3>
      <p className="max-w-[28ch] text-[13.5px] wrap-anywhere text-muted">
        {custom.note ?? `Share reference photos and ${maker} will make it for you.`}
      </p>
      {custom.startingPrice != null && (
        <span className="font-display text-[1.1rem] font-semibold tabular-nums">
          from {formatRupees(custom.startingPrice)}
        </span>
      )}
    </Link>
  );
}

/** Nothing on the shelves yet. No link to other shops: this customer came for this one. */
function NoDesigns({ shop }) {
  return (
    <div className="grid justify-items-center gap-4 rounded-card border border-line bg-surface px-4 py-9 text-center">
      <div className="flex items-end">
        <Mascot className="h-32" />
        <EmptyBasket className="-ml-2 h-13" />
      </div>
      <div className="grid gap-1">
        <p className="font-display text-[1.15rem] font-semibold text-balance">
          {shop.displayName} hasn’t added any designs yet. Check back soon.
        </p>
        <p className="text-muted">Good things take a few more stitches.</p>
      </div>
    </div>
  );
}

/** The shop's shape while it loads: header, then design cards. */
function ShopSkeleton() {
  return (
    <LoadingShape label="Loading the shop" className="grid gap-8">
      <div>
        <Skeleton className="h-9 w-full rounded-none sm:h-12" />
        <div className="grid justify-items-center gap-3 bg-surface px-4 py-6 sm:grid-cols-[auto_1fr] sm:items-center sm:justify-items-start sm:gap-x-6 sm:px-8">
          <Skeleton className="size-24 rounded-full sm:size-32" />
          <span className="grid w-full justify-items-center gap-3 sm:justify-items-start">
            <Skeleton className="h-8 w-56 max-w-full" />
            <Skeleton className="h-10 w-80 max-w-full" />
          </span>
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-[18px]">
        {Array.from({ length: 4 }, (_, i) => (
          <DesignCardSkeleton key={i} />
        ))}
      </div>
    </LoadingShape>
  );
}

/** /c/:handle: a crocheter's shop, the link from their Instagram bio. Public, no login. */
export default function ShopPage() {
  const { handle } = useParams();
  const { data: shop, isLoading, isError, error, refetch } = useGetShopQuery(handle);

  if (isLoading) return <ShopSkeleton />;
  if (isError && error?.status === 404) return <NotFoundPage />;
  if (isError) {
    return <LoadError error={error} onRetry={refetch} fallback={'Couldn’t load this shop.'} />;
  }

  const maker = firstName(shop.displayName);
  const color = yarnFor(shop.handle);
  const empty = shop.designs.length === 0;

  return (
    <>
      <title>{`${shop.displayName} · Loopbook`}</title>
      {shop.bio && <meta name="description" content={shop.bio.slice(0, 160)} />}
      <ShopBanner shop={shop} color={color} />
      {/* On phones the designs come first: they are what people opened the link for. */}
      <div className="flex flex-col">
        <HowItWorks maker={maker} custom={shop.custom.accepting} color={color} />

        <section aria-labelledby="designs">
          <h2 id="designs" className="mb-3 text-[1.25rem]">
            Designs
          </h2>
          {empty && !shop.custom.accepting ? (
            <NoDesigns shop={shop} />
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
                  <CustomCard
                    handle={shop.handle}
                    maker={maker}
                    custom={shop.custom}
                    color={color}
                  />
                </li>
              )}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
