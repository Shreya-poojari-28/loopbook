import { useAppDispatch } from '@/app/hooks.js';
import { setPreviewRole } from '@/features/auth/preview.js';
import { useAuth } from '@/features/auth/useAuth.js';

/**
 * Development only: view the pages as a role without signing in. The fake user has no
 * token, so API calls that need one fail; sign in for real to test those.
 */
export function DevPreviewSwitch() {
  const { user, preview } = useAuth();
  const dispatch = useAppDispatch();
  if (!import.meta.env.DEV) return null;

  // A real session is shown as such; switching to a preview replaces it in this tab only.
  return (
    <label className="flex items-center gap-2 text-[13px] text-muted">
      Preview as
      <select
        value={preview ? user.role : ''}
        onChange={(e) => setPreviewRole(dispatch, e.target.value)}
        className="rounded-md border border-field-line bg-surface px-2 py-1 text-ink"
      >
        <option value="">{user && !preview ? 'Your account' : 'Signed out'}</option>
        <option value="customer">Customer</option>
        <option value="crocheter">Crocheter</option>
        <option value="admin">Admin</option>
      </select>
    </label>
  );
}
