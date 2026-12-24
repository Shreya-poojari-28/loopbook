import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { cn } from '@/utils/cn.js';
import { ROLE_LABEL } from './navLinks.js';

const itemClass =
  'block w-full rounded-md px-3 py-2 text-left text-[14px] text-ink no-underline hover:bg-sunk focus-visible:bg-sunk';

/**
 * The signed-in person's name with a small menu (disclosure pattern: a button that shows a
 * list of links and the sign-out button). Closes on Escape, outside click and navigation.
 */
export function AccountMenu({ user, preview, onSignOut, signingOut }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef(null);
  const buttonRef = useRef(null);
  const { pathname } = useLocation();

  // Close when the page changes (adjusting state while rendering, not in an effect).
  const [openedOn, setOpenedOn] = useState(pathname);
  if (openedOn !== pathname) {
    setOpenedOn(pathname);
    if (open) setOpen(false);
  }

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const initial = user.name?.trim()[0]?.toUpperCase() ?? '?';
  const role = ROLE_LABEL[user.role] ?? user.role;

  return (
    <div ref={rootRef} className="relative ml-auto sm:ml-0">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full py-1 pr-2.5 pl-1 text-left text-[13.5px] hover:bg-sunk"
      >
        <span
          aria-hidden="true"
          className="grid size-[30px] place-items-center rounded-full bg-accent-soft font-display font-semibold text-accent"
        >
          {initial}
        </span>
        <span className="grid leading-tight">
          <span className="max-w-[16ch] truncate font-medium text-ink">{user.name}</span>
          <span className="text-[12px] text-muted">
            {role}
            {preview && ' · preview'}
          </span>
        </span>
        <span className="sr-only">, account menu</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 12 12"
          className={cn('size-3 text-muted transition-transform', open && 'rotate-180')}
        >
          <path d="M2 4.5 6 8l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      </button>

      <div
        id={menuId}
        hidden={!open}
        className="absolute right-0 z-20 mt-1.5 w-56 rounded-card border border-line bg-surface p-1.5 shadow-pop"
      >
        {user.email && (
          <p className="truncate px-3 pt-1.5 pb-2 text-[12.5px] text-muted">{user.email}</p>
        )}
        <ul className="grid gap-0.5">
          {user.role === 'crocheter' && (
            <li>
              <Link to="/shop/settings" className={itemClass}>
                Shop settings
              </Link>
            </li>
          )}
          {user.role === 'customer' && (
            <li>
              <Link to="/me/requests" className={itemClass}>
                My requests
              </Link>
            </li>
          )}
          {user.role !== 'admin' && (
            <li>
              <Link to="/me/favourites" className={itemClass}>
                Saved designs
              </Link>
            </li>
          )}
          <li className="mt-1 border-t border-line pt-1">
            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              className={cn(itemClass, 'font-semibold disabled:opacity-60')}
            >
              {signingOut ? 'Signing out…' : preview ? 'End preview' : 'Sign out'}
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
}
