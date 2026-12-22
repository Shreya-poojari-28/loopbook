import { lazyPage } from './lazyPage.jsx';

const MakeKitPage = lazyPage(() => import('@/features/kit/MakeKitPage.jsx'));
const InboxPage = lazyPage(() => import('@/features/inbox/InboxPage.jsx'));
const MyDesignsPage = lazyPage(() => import('@/features/originals/MyDesignsPage.jsx'));
const OriginalEditorPage = lazyPage(() => import('@/features/originals/OriginalEditorPage.jsx'));
const ShopSettingsPage = lazyPage(() => import('@/features/shopSettings/ShopSettingsPage.jsx'));

/** Signed-in crocheters and admins (admins check originals' patterns when reviewing). */
export const makerRoutes = [{ path: 'designs/:slug/kit', element: <MakeKitPage /> }];

/** Signed-in crocheters only. */
export const crocheterRoutes = [
  { path: 'inbox', element: <InboxPage /> },
  { path: 'shop/settings', element: <ShopSettingsPage /> },
  { path: 'shop/designs', element: <MyDesignsPage /> },
  { path: 'shop/designs/new', element: <OriginalEditorPage /> },
  { path: 'shop/designs/:id/edit', element: <OriginalEditorPage /> },
];
