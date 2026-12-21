import PlaceholderPage from '@/pages/PlaceholderPage.jsx';

/* Admin pages, all in the lazy admin chunk. Each is replaced by its own ticket. */
export const AdminDashboardPage = () => <PlaceholderPage title="Dashboard" ticket="FE-25" />;
export const AdminDesignsPage = () => <PlaceholderPage title="Designs" ticket="FE-12" />;
export const AdminDesignEditorPage = () => <PlaceholderPage title="Design editor" ticket="FE-10" />;
export const AdminCategoriesPage = () => <PlaceholderPage title="Categories" ticket="FE-12" />;
export const AdminReviewsPage = () => <PlaceholderPage title="Review queue" ticket="FE-24" />;
export const AdminRequestsPage = () => (
  <PlaceholderPage title="All requests" ticket="a later ticket" />
);
export const AdminUsersPage = () => <PlaceholderPage title="Users" ticket="a later ticket" />;
