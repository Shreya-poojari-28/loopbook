import PlaceholderPage from '@/pages/PlaceholderPage.jsx';

/** Any signed-in account (customers mostly; crocheters can save designs too). */
export const signedInRoutes = [
  {
    path: 'me/favourites',
    element: <PlaceholderPage title="Saved designs" ticket="a later ticket" />,
  },
];
