import { lazy, Suspense } from 'react';
import { Spinner } from '@/components/ui/index.js';

// Everything here is a separate chunk that only loads after AdminRoute lets the user in.
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout.jsx'));
const page = (name) =>
  lazy(() => import('@/pages/admin/AdminPages.jsx').then((m) => ({ default: m[name] })));

const Dashboard = page('AdminDashboardPage');
const Designs = page('AdminDesignsPage');
const DesignEditor = lazy(() => import('@/features/admin/designEditor/DesignEditorPage.jsx'));
const Categories = page('AdminCategoriesPage');
const Reviews = page('AdminReviewsPage');
const Requests = page('AdminRequestsPage');
const Users = page('AdminUsersPage');

function Loading() {
  return (
    <div className="grid min-h-[30vh] place-items-center text-muted">
      <Spinner className="size-6" label="Loading" />
    </div>
  );
}

/** Children of /admin (signed-in admins only; everyone else gets the 404). */
export const adminRoutes = [
  {
    element: (
      <Suspense fallback={<Loading />}>
        <AdminLayout />
      </Suspense>
    ),
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'designs', element: <Designs /> },
      { path: 'designs/new', element: <DesignEditor /> },
      { path: 'designs/:id/edit', element: <DesignEditor /> },
      { path: 'categories', element: <Categories /> },
      { path: 'reviews', element: <Reviews /> },
      { path: 'requests', element: <Requests /> },
      { path: 'users', element: <Users /> },
      { path: '*', element: <NotFoundInAdmin /> },
    ],
  },
];

function NotFoundInAdmin() {
  return (
    <section className="grid gap-2">
      <title>Not found · Admin · Loopbook</title>
      <h1>No admin page here</h1>
      <p className="text-muted">Use the menu above to pick a section.</p>
    </section>
  );
}
