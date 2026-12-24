import { useSelector } from 'react-redux';
import { Link } from 'react-router';
import { Mascot, ScallopEdge } from '@/components/art/index.js';
import { LoadError, Spinner } from '@/components/ui/index.js';
import { selectUser } from '@/features/auth/authSlice.js';
import { ShopLinkBox } from '@/features/shops/ShopLinkBox.jsx';
import { useGetMyShopQuery } from '@/features/shops/shopsApi.js';
import { OfferingsEditor } from './OfferingsEditor.jsx';
import { OpenShopChecklist } from './OpenShopChecklist.jsx';
import { ProfileForm } from './ProfileForm.jsx';
import { shopReady } from './shopReady.js';

/** /shop/settings: set up the shop, then keep its details and designs up to date. */
export default function ShopSettingsPage() {
  const user = useSelector(selectUser);
  const { data: shop, isLoading, isError, error, refetch } = useGetMyShopQuery();

  const isNew = !isLoading && !isError && !shop;
  const settled = !isLoading && !isError;

  return (
    <section className="grid grid-cols-1 gap-6">
      <title>My shop · Loopbook</title>
      <div>
        <header className="grid gap-5 rounded-t-panel bg-blush bg-stitches px-4 pt-5 pb-4 sm:px-7 sm:pt-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <div className="flex items-center gap-4">
              {isNew && <Mascot className="h-24 shrink-0 sm:h-28" />}
              <div className="grid gap-1">
                <h1 className="text-[clamp(1.6rem,3vw,2rem)]">
                  {isNew ? 'Let’s open your shop' : 'My shop'}
                </h1>
                <p className="text-muted">
                  {isNew ? (
                    'Three small steps, then customers can order from you.'
                  ) : (
                    <>
                      Customers order from your shop link.{' '}
                      {shop && (
                        <Link to={shop.shopPath} className="text-accent underline">
                          See your shop as they do
                        </Link>
                      )}
                    </>
                  )}
                </p>
              </div>
            </div>
            {shop && <ShopLinkBox shopPath={shop.shopPath} />}
          </div>
          {settled && !shopReady(shop).all && (
            <div className="rounded-panel border border-line bg-surface p-4 sm:justify-self-start sm:pr-10">
              <OpenShopChecklist shop={shop} />
            </div>
          )}
        </header>
        <ScallopEdge className="text-blush" />
      </div>

      {isError ? (
        <LoadError error={error} onRetry={refetch} fallback={'Couldn’t load your shop.'} />
      ) : isLoading ? (
        <div className="grid min-h-[30vh] place-items-center text-muted">
          <Spinner className="size-6" label="Loading your shop" />
        </div>
      ) : (
        <>
          <ProfileForm key={shop ? 'shop' : 'new'} shop={shop ?? null} accountName={user?.name} />
          {shop && <OfferingsEditor key={shop.handle} offerings={shop.offerings ?? []} />}
        </>
      )}
    </section>
  );
}
