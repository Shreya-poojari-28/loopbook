import { lazyPage } from './lazyPage.jsx';

const SavedDesignsPage = lazyPage(() => import('@/features/favourites/SavedDesignsPage.jsx'));
const MyRequestsPage = lazyPage(() => import('@/features/requests/MyRequestsPage.jsx'));

/** Any signed-in account (customers mostly; crocheters can save designs too). */
export const signedInRoutes = [
  { path: 'me/favourites', element: <SavedDesignsPage /> },
  { path: 'me/requests', element: <MyRequestsPage /> },
];
