import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router';
import { ChainDivider } from '@/components/art/index.js';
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
              className="group relative block rounded-md px-2.5 pt-1.5 pb-3 font-medium text-muted no-underline hover:bg-sunk hover:text-ink aria-[current=page]:text-ink sm:pt-3"
            >
              {l.label}
              {/* The current page is underlined with chain stitches. */}
              <span className="absolute inset-x-2 bottom-0 hidden group-aria-[current=page]:block">
                <ChainDivider className="text-accent" />
              </span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
