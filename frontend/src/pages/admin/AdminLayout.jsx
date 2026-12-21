import { NavLink, Outlet } from 'react-router';
import { useAppSelector } from '@/app/hooks.js';
import { selectSessionExpiresAt } from '@/features/auth/authSlice.js';

const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

const LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/designs', label: 'Designs' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/reviews', label: 'Reviews' },
  { to: '/admin/requests', label: 'Requests' },
  { to: '/admin/users', label: 'Users' },
];

/** Admin area shell (lazy-loaded: only admins download this chunk). */
export default function AdminLayout() {
  const endsAt = useAppSelector(selectSessionExpiresAt);
  return (
    <div className="grid gap-6">
      <meta name="robots" content="noindex, nofollow" />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Admin" className="flex flex-wrap gap-1 rounded-panel bg-sunk p-1">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-muted no-underline aria-[current=page]:bg-surface aria-[current=page]:text-ink"
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        {endsAt && (
          <p className="text-[13px] text-muted">
            Signed in until <time dateTime={endsAt}>{timeFormat.format(new Date(endsAt))}</time>
          </p>
        )}
      </div>
      <Outlet />
    </div>
  );
}
