import { NavLink, Outlet } from 'react-router';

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
  return (
    <div className="grid gap-6">
      <meta name="robots" content="noindex, nofollow" />
      <nav aria-label="Admin" className="rounded-panel bg-sunk flex flex-wrap gap-1 p-1">
        {LINKS.map((l) => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.end}
            className="text-muted aria-[current=page]:bg-surface aria-[current=page]:text-ink rounded-md px-3 py-1.5 text-sm font-medium no-underline"
          >
            {l.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}
