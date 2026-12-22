import PlaceholderPage from '@/pages/PlaceholderPage.jsx';
import { lazyPage } from './lazyPage.jsx';

const MakeKitPage = lazyPage(() => import('@/features/kit/MakeKitPage.jsx'));
const InboxPage = lazyPage(() => import('@/features/inbox/InboxPage.jsx'));
const ShopSettingsPage = lazyPage(() => import('@/features/shopSettings/ShopSettingsPage.jsx'));

/** Signed-in crocheters and admins (admins check originals' patterns when reviewing). */
export const makerRoutes = [{ path: 'designs/:slug/kit', element: <MakeKitPage /> }];

/** Signed-in crocheters only. */
export const crocheterRoutes = [
  { path: 'inbox', element: <InboxPage /> },
  { path: 'shop/settings', element: <ShopSettingsPage /> },
  { path: 'shop/designs', element: <PlaceholderPage title="My designs" ticket="FE-23" /> },
  { path: 'shop/designs/new', element: <PlaceholderPage title="New design" ticket="FE-23" /> },
  {
    path: 'shop/designs/:id/edit',
    element: <PlaceholderPage title="Edit design" ticket="FE-23" />,
  },
];
