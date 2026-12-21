import { useAuth } from '@/features/auth/useAuth.js';

const OPTIONS = [
  { value: '', label: 'Signed out' },
  { value: 'customer', label: 'Customer' },
  { value: 'crocheter', label: 'Crocheter' },
  { value: 'admin', label: 'Admin' },
];

/** Development only: view the site as each role until real sign-in exists (FE-4/FE-5). */
export function DevPreviewSwitch() {
  const { user, previewAs } = useAuth();
  if (!import.meta.env.DEV || !previewAs) return null;
  return (
    <label className="text-muted flex items-center gap-2 text-[13px]">
      Preview as
      <select
        value={user?.role ?? ''}
        onChange={(e) => previewAs(e.target.value)}
        className="border-field-line bg-surface text-ink rounded-md border px-2 py-1"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
