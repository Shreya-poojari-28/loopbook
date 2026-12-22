import PlaceholderPage from '@/pages/PlaceholderPage.jsx';

/* Admin pages, all in the lazy admin chunk. Each placeholder is replaced by its own ticket. */
export { default as AdminDesignsPage } from '@/features/admin/designsTable/AdminDesignsPage.jsx';
export { default as AdminCategoriesPage } from '@/features/admin/categories/AdminCategoriesPage.jsx';
export const AdminDashboardPage = () => <PlaceholderPage title="Dashboard" ticket="FE-25" />;
export const AdminReviewsPage = () => <PlaceholderPage title="Review queue" ticket="FE-24" />;
export const AdminRequestsPage = () => (
  <PlaceholderPage title="All requests" ticket="a later ticket" />
);
export const AdminUsersPage = () => <PlaceholderPage title="Users" ticket="a later ticket" />;
