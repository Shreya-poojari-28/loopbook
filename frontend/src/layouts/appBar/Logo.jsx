import { Link } from 'react-router';
import { Art } from '@/components/art/Art.jsx';
import { BallShape } from '@/components/art/shapes.jsx';
import { yarn } from '@/components/art/yarnColors.js';

const TAIL = 'M22 30c5 6 12 7 22 5s20-3 32-1 24 3 34 0 14-1 17 1';

/** The name, with a ball of yarn whose tail runs under it. */
export function Logo() {
  return (
    <Link
      to="/"
      className="relative flex h-10 items-center pr-1.5 pb-1 pl-[38px] font-display text-xl font-semibold text-ink no-underline"
    >
      <Art viewBox="0 0 132 40" className="absolute top-0 left-0 h-10 w-[132px]">
        <path d={TAIL} strokeWidth="4.2" />
        <path d={TAIL} stroke={yarn('pink')} strokeWidth="2.2" />
        <BallShape color="pink" transform="translate(-3 -1) scale(.58)" />
      </Art>
      <span className="relative">Loopbook</span>
    </Link>
  );
}
