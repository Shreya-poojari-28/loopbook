import { Link } from 'react-router';
import { ChainDivider, ScallopEdge, YarnBall, YarnBasket } from '@/components/art/index.js';
import { ThemeToggle } from '@/components/ui/index.js';
import { useAuth } from '@/features/auth/useAuth.js';
import { FOOTER_EXTRAS, NAV_LINKS } from './appBar/navLinks.js';
import { DevPreviewSwitch } from './DevPreviewSwitch.jsx';

function useFooterLinks() {
  const { status, user } = useAuth();
  const role = status === 'signedIn' && NAV_LINKS[user?.role] ? user.role : 'guest';
  // Until the session is known, no "Sign in" that would vanish a moment later.
  return [...NAV_LINKS[role], ...(status === 'loading' ? [] : FOOTER_EXTRAS[role])];
}

/** Bottom of every page: what Loopbook is, links for the role, and the theme switch. */
export function Footer() {
  const links = useFooterLinks();
  return (
    <footer>
      <ScallopEdge flip className="text-peach" />
      <div className="bg-peach">
        <div className="mx-auto grid max-w-page gap-x-10 gap-y-7 px-4 pt-7 sm:grid-cols-[1fr_auto] lg:grid-cols-[1.2fr_1fr_auto]">
          <div className="flex items-center gap-4 sm:col-span-2 lg:col-span-1">
            <YarnBasket className="h-20 sm:h-24" />
            <div className="grid gap-0.5">
              <p className="font-display text-lg font-semibold">Loopbook</p>
              <p className="max-w-[30ch] text-[14px] text-muted">
                Crochet designs, made for you by hand, one stitch at a time.
              </p>
            </div>
          </div>
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-6 text-[14.5px]">
              {links.map((l) => (
                <li key={l.to}>
                  <Link
                    to={l.to}
                    className="inline-block py-1.5 font-medium text-ink no-underline hover:underline"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="grid content-start justify-items-start gap-3">
            <ThemeToggle className="border border-stitch" />
            <DevPreviewSwitch />
          </div>
        </div>
        {/*
          Netlify pins a badge (196 × 63 px) to the bottom right of the screen, above everything.
          This row holds only a drawing, and stops short of it.
        */}
        <div aria-hidden="true" className="mx-auto max-w-page px-4 pt-5 pb-5">
          <div className="mr-[212px] flex h-16 items-end">
            <YarnBall color="pink" className="-mr-1 h-10" />
            <div className="min-w-0 flex-1 pb-0.5">
              <ChainDivider />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
