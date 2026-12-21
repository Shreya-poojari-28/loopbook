import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router';
import { NAV_LINKS } from './navLinks.js';

/** Role-based links; on narrow screens they scroll sideways instead of wrapping. */
export function MainNav({ role }) {
  const links = NAV_LINKS[role] ?? NAV_LINKS.guest;
  const listRef = useRef(null);
  const { pathname } = useLocation();

  // Keep the current page's link in view when the row is scrollable.
  useEffect(() => {
    const list = listRef.current;
    const current = list?.querySelector('[aria-current="page"]');
    if (!current || list.scrollWidth <= list.clientWidth) return;
    list.scrollLeft = current.offsetLeft - (list.clientWidth - current.offsetWidth) / 2;
  }, [pathname, role]);

  return (
    <nav
      aria-label="Main"
      className="order-last -mx-4 w-[calc(100%+2rem)] sm:order-none sm:mx-0 sm:w-auto sm:flex-1"
    >
      <ul
        ref={listRef}
        className="flex [scrollbar-width:none] gap-1 overflow-x-auto px-4 text-[15px] whitespace-nowrap sm:px-0"
      >
        {links.map((l) => (
          <li key={l.to}>
            <NavLink
              to={l.to}
              end={l.end}
              className="block rounded-md px-2.5 py-1.5 font-medium text-muted no-underline hover:bg-sunk hover:text-ink aria-[current=page]:bg-accent-soft aria-[current=page]:text-ink"
            >
              {l.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
