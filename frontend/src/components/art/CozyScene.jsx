import { cn } from '@/utils/cn.js';
import { Art } from './Art.jsx';
import { BasketOfYarnShape, HookShape, MascotShape, ParcelShape } from './shapes.jsx';
import { yarn } from './yarnColors.js';

/** A crocheted blanket still being made, with the hook in it. */
function BlanketShape(props) {
  return (
    <g {...props}>
      <HookShape color="orange" transform="translate(66 -18) rotate(32) scale(.62)" />
      <path d="M4 22h62v14H4Z" fill={yarn('pink')} />
      <path d="M4 36h62v14H4Z" fill={yarn('yellow')} />
      <path
        d="M4 50h62v12q-5 9-10.3 0-5 9-10.3 0-5 9-10.4 0-5 9-10.3 0-5 9-10.3 0-5 9-10.4 0Z"
        fill={yarn('mint')}
      />
      <path
        d="M10 27l3 3.5 3-3.5M24 27l3 3.5 3-3.5M38 27l3 3.5 3-3.5M52 27l3 3.5 3-3.5M10 41l3 3.5 3-3.5M24 41l3 3.5 3-3.5M38 41l3 3.5 3-3.5M52 41l3 3.5 3-3.5"
        strokeWidth="1.7"
        opacity=".45"
      />
    </g>
  );
}

/**
 * The bunny at home: an armchair, a lamp and a basket of yarn. Beside the chair is a gift for a
 * customer, or a blanket being made for a crocheter; one fades into the other.
 */
export function CozyScene({ role = 'customer', ...props }) {
  const shown = (on) =>
    cn('transition-opacity duration-500 motion-reduce:transition-none', !on && 'opacity-0');
  return (
    <Art viewBox="0 0 340 252" {...props}>
      <ellipse cx="170" cy="224" rx="164" ry="24" fill={yarn('blue')} />
      <ellipse
        cx="170"
        cy="224"
        rx="150"
        ry="18"
        strokeWidth="1.7"
        strokeDasharray="6 6"
        opacity=".5"
      />
      {/* picture and lamp */}
      <rect x="22" y="44" width="46" height="50" rx="7" fill={yarn('orange')} />
      <rect x="29" y="51" width="32" height="36" rx="3" fill={yarn('cream')} />
      <path
        d="M45 78c-7-4-11-7.5-11-12 0-6 8-7 11-2 3-5 11-4 11 2 0 4.5-4 8-11 12Z"
        fill={yarn('pink')}
      />
      <path d="M284 60v150" strokeWidth="6" />
      <path d="M284 60v150" stroke={yarn('cream')} strokeWidth="2.5" />
      <path d="M268 18h32l16 44h-64Z" fill={yarn('yellow')} />
      <path d="M257 52h54" strokeWidth="1.7" strokeDasharray="4 5" opacity=".6" />
      {/* armchair */}
      <path d="M90 204v14M218 204v14" strokeWidth="9" />
      <rect x="84" y="22" width="140" height="150" rx="42" fill={yarn('lilac')} />
      <path
        d="M102 58c6-14 18-20 32-20h40c14 0 26 6 32 20"
        strokeWidth="1.7"
        strokeDasharray="6 6"
        opacity=".5"
      />
      <rect x="78" y="164" width="152" height="44" rx="12" fill={yarn('lilac')} />
      <rect x="92" y="150" width="124" height="28" rx="13" fill={yarn('pink')} />
      <MascotShape transform="translate(100 32) scale(.83)" />
      <rect x="62" y="116" width="36" height="92" rx="18" fill={yarn('lilac')} />
      <rect x="210" y="116" width="36" height="92" rx="18" fill={yarn('lilac')} />
      <path d="M80 134v56M228 134v56" strokeWidth="1.7" strokeDasharray="6 6" opacity=".5" />
      <BasketOfYarnShape transform="translate(232 148) scale(.56)" strokeWidth="3" />
      <g className={shown(role === 'customer')}>
        <ParcelShape transform="translate(2 154) scale(.86)" />
      </g>
      <g className={shown(role === 'crocheter')}>
        <BlanketShape transform="translate(4 160)" />
      </g>
    </Art>
  );
}
