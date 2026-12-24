import { Link } from 'react-router';
import { GrannySquare, ScallopEdge, YarnBasket } from '@/components/art/index.js';
import { Button, Card, LoadingShape } from '@/components/ui/index.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { DesignCard, DesignCardSkeleton } from '@/features/designs/DesignCard.jsx';
import { useListCategoriesQuery, useListDesignsQuery } from '@/features/designs/designsApi.js';
import { filtersToSearch } from '@/features/designs/libraryFilters.js';
import { ShopCard } from '@/features/shops/ShopCard.jsx';
import { useListShopsQuery } from '@/features/shops/shopsApi.js';
import { HeroScene } from './HeroScene.jsx';
import { HowItWorks } from './HowItWorks.jsx';

const NEWEST = { sort: 'newest', limit: 4 };
const MAX_SHOPS = 3;
const DESIGN_GRID = 'grid grid-cols-2 gap-3 sm:gap-[18px] lg:grid-cols-4';
const SQUARES = [
  ['yellow', 'pink', 'mint'],
  ['pink', 'blue', 'yellow'],
  ['yellow', 'orange', 'lilac'],
  ['orange', 'mint', 'pink'],
  ['pink', 'yellow', 'blue'],
  ['yellow', 'lilac', 'orange'],
];

function Hero() {
  return (
    <div>
      <header className="grid items-center gap-6 rounded-t-panel bg-blush bg-stitches px-5 pt-8 pb-6 sm:px-10 md:grid-cols-[1.05fr_1fr] md:pt-10">
        <div className="grid justify-items-start gap-4">
          <h1 className="text-[clamp(2.1rem,5.4vw,3.4rem)]">Handmade crochet, made just for you</h1>
          <p className="max-w-[42ch] text-[1.05rem]">
            Choose a crocheter, pick a design from their shop, and they make it for you.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <Button as={Link} to="/crocheters" variant="primary">
              Choose a crocheter
            </Button>
            <Button as={Link} to="/designs">
              Browse designs
            </Button>
          </div>
        </div>
        <HeroScene />
      </header>
      <ScallopEdge className="text-blush" />
    </div>
  );
}

/** A titled part of the page with a "see all" link. */
function Section({ id, title, to, more, children }) {
  return (
    <section aria-labelledby={id} className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id={id}>{title}</h2>
        <Link to={to} className="text-[14.5px] font-semibold text-accent underline">
          {more}
        </Link>
      </div>
      {children}
    </section>
  );
}

function Categories() {
  const { data: categories = [] } = useListCategoriesQuery();
  if (categories.length === 0) return null;
  return (
    <Section id="categories" title="What would you like?" to="/designs" more="See all designs">
      <ul className="flex flex-wrap justify-center gap-x-2 gap-y-4 sm:gap-x-4">
        {categories.map((c, i) => (
          <li key={c.slug} className="w-[30%] sm:w-32">
            <Link
              to={`/designs${filtersToSearch({ category: c.slug })}`}
              className="group grid justify-items-center gap-2 rounded-card p-1 text-center font-display font-medium text-ink no-underline"
            >
              <GrannySquare
                colors={SQUARES[i % SQUARES.length]}
                className="w-full max-w-28 transition-transform motion-safe:group-hover:-rotate-3"
              />
              <span className="leading-tight break-words group-hover:underline">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function NewestDesigns() {
  const { data, isLoading } = useListDesignsQuery(NEWEST);
  const designs = data?.items ?? [];
  if (!isLoading && designs.length === 0) return null;
  return (
    <Section id="newest" title="Fresh off the hook" to="/designs?sort=newest" more="See the newest">
      {isLoading ? (
        <LoadingShape label="Loading the newest designs" className={DESIGN_GRID}>
          {Array.from({ length: NEWEST.limit }, (_, i) => (
            <DesignCardSkeleton key={i} />
          ))}
        </LoadingShape>
      ) : (
        <ul className={DESIGN_GRID}>
          {designs.map((d) => (
            <li key={d.id} className="grid">
              <DesignCard design={d} sizes="(min-width: 1024px) 270px, 46vw" />
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}

function Crocheters() {
  const { data } = useListShopsQuery({ page: 1 });
  const shops = (data?.items ?? []).slice(0, MAX_SHOPS);
  if (shops.length === 0) return null;
  return (
    <Section id="crocheters" title="Meet the crocheters" to="/crocheters" more="See all crocheters">
      <ul className="grid gap-[18px] sm:grid-cols-2 lg:grid-cols-3">
        {shops.map((shop) => (
          <li key={shop.handle} className="grid">
            <ShopCard shop={shop} heading="h3" />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function ForMakers() {
  return (
    <Card as="section" stitched aria-labelledby="makers">
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 p-2 text-center sm:justify-start sm:text-left">
        <YarnBasket className="h-24" />
        <div className="grid flex-1 basis-64 gap-1">
          <h2 id="makers">Do you crochet?</h2>
          <p className="text-muted">
            Open your shop, share one link, and get your requests in one tidy inbox.
          </p>
        </div>
        <Button as={Link} to="/register?as=crocheter" variant="primary">
          Open your shop
        </Button>
      </div>
    </Card>
  );
}

/** Home. Parts with nothing to show (or that didn't load) are left out. */
export default function HomePage() {
  const { status } = useAuth();
  return (
    <div className="grid grid-cols-1 gap-12 sm:gap-14">
      <title>Loopbook · Crochet designs, made for you</title>
      <Hero />
      <HowItWorks />
      <Categories />
      <NewestDesigns />
      <Crocheters />
      {status === 'signedOut' && <ForMakers />}
    </div>
  );
}
