import { useSelector } from 'react-redux';
import { Link } from 'react-router';
import { Alert, Button, Spinner } from '@/components/ui/index.js';
import { selectUser } from '@/features/auth/authSlice.js';
import { ShopLinkBox } from '@/features/shops/ShopLinkBox.jsx';
import { useGetMyShopQuery } from '@/features/shops/shopsApi.js';
import { OfferingsEditor } from './OfferingsEditor.jsx';
import { ProfileForm } from './ProfileForm.jsx';

/** /shop/settings: set up the shop, then keep its details and designs up to date. */
export default function ShopSettingsPage() {
  const user = useSelector(selectUser);
  const { data: shop, isLoading, isError, error, refetch } = useGetMyShopQuery();

  return (
    <section className="grid max-w-3xl gap-6">
      <title>My shop · Loopbook</title>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-1">
          <h1 className="text-[1.6rem]">{shop ? 'My shop' : 'Set up your shop'}</h1>
          <p className="text-muted">
            {shop ? (
              <>
                Customers order from your shop link.{' '}
                <Link to={shop.shopPath} className="text-accent underline">
                  See your shop as they do
                </Link>
              </>
            ) : (
              'Pick a link and add your contact details. Then choose the designs you make.'
            )}
          </p>
        </div>
        {shop && <ShopLinkBox shopPath={shop.shopPath} />}
      </div>

      {isError ? (
        <Alert>
          <span className="flex flex-wrap items-center justify-between gap-3">
            {error?.message ?? 'Couldn’t load your shop.'}
            <Button size="sm" onClick={refetch}>
              Try again
            </Button>
          </span>
        </Alert>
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
