import { lazyPage } from './lazyPage.jsx';

const SavedDesignsPage = lazyPage(() => import('@/features/favourites/SavedDesignsPage.jsx'));

/** Any signed-in account (customers mostly; crocheters can save designs too). */
export const signedInRoutes = [{ path: 'me/favourites', element: <SavedDesignsPage /> }];
