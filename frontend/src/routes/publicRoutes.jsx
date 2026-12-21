import HomePage from '@/pages/HomePage.jsx';
import PlaceholderPage from '@/pages/PlaceholderPage.jsx';

/** Anyone, signed in or not. */
export const publicRoutes = [
  { index: true, element: <HomePage /> },
  { path: 'designs', element: <PlaceholderPage title="Designs" ticket="FE-8" /> },
  { path: 'designs/:slug', element: <PlaceholderPage title="Design" ticket="FE-9" /> },
  { path: 'login', element: <PlaceholderPage title="Sign in" ticket="FE-5" /> },
  { path: 'register', element: <PlaceholderPage title="Create an account" ticket="FE-5" /> },
  // Not linked from anywhere; see DESIGN.md "Keeping the admin site hidden".
  {
    path: 'admin/login',
    element: (
      <PlaceholderPage title="Sign in" ticket="FE-6">
        <meta name="robots" content="noindex, nofollow" />
      </PlaceholderPage>
    ),
  },
  { path: 'c/:handle', element: <PlaceholderPage title="Shop" ticket="FE-17" /> },
  {
    path: 'c/:handle/custom',
    element: <PlaceholderPage title="Request something custom" ticket="FE-20" />,
  },
  { path: 'track/:code', element: <PlaceholderPage title="Your request" ticket="FE-19" /> },
];
