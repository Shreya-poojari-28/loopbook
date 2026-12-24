import { Art } from './Art.jsx';
import {
  BallShape,
  BasketOfYarnShape,
  BasketShape,
  HookShape,
  MascotShape,
  ParcelShape,
} from './shapes.jsx';
import { yarn } from './yarnColors.js';

/*
 * The yarn-basket set: our own drawings, in the theme's colours. Shared by every page,
 * so a new page looks like the rest. See them all at /ui while `npm run dev` runs.
 */

export function YarnBall({ color, ...props }) {
  return (
    <Art viewBox="4 4 74 58" {...props}>
      <BallShape color={color} tail />
    </Art>
  );
}

export function CrochetHook({ color, ...props }) {
  return (
    <Art viewBox="0 2 24 96" {...props}>
      <HookShape color={color} />
    </Art>
  );
}

export function YarnBasket(props) {
  return (
    <Art viewBox="0 0 180 150" {...props}>
      <BasketOfYarnShape />
    </Art>
  );
}

/** The same basket with nothing in it, for an empty list. */
export function EmptyBasket(props) {
  return (
    <Art viewBox="10 68 158 80" {...props}>
      <BasketShape />
      <ellipse cx="89" cy="86" rx="72" ry="14" fill={yarn('orange')} />
      <ellipse cx="89" cy="85" rx="60" ry="8" fill="var(--art-line)" fillOpacity=".55" />
    </Art>
  );
}

const HEARTS = [
  { color: 'yellow', transform: 'translate(58 18) scale(2)' },
  { color: 'pink', transform: 'translate(24 38) rotate(-10 14 14) scale(1.9)' },
  { color: 'lilac', transform: 'translate(98 36) rotate(12 14 14) scale(1.9)' },
];

/** A blank pattern page with a hook across its corner: a design still to write. */
export function PatternPage({ color = 'lilac', ...props }) {
  return (
    <Art viewBox="0 0 112 120" {...props}>
      <path
        d="M14 8h56l20 20v78c0 4-2 6-6 6H14c-4 0-6-2-6-6V14c0-4 2-6 6-6Z"
        fill={yarn('cream')}
      />
      <path d="M70 8v14c0 4 2 6 6 6h14Z" fill={yarn('yellow')} />
      <path d="M20 26h34M20 40h26" strokeWidth="1.9" opacity=".6" />
      <path
        d="M20 58l5 5 5-5M36 58l5 5 5-5M20 74l5 5 5-5M36 74l5 5 5-5M52 74l5 5 5-5M20 90l5 5 5-5M36 90l5 5 5-5"
        strokeWidth="1.9"
        opacity=".45"
      />
      <HookShape color={color} transform="translate(82 24) rotate(24) scale(.86)" />
    </Art>
  );
}

/** An open sketchbook with a ball of yarn on it: where a first design starts. */
export function Sketchbook({ color = 'pink', ...props }) {
  return (
    <Art viewBox="0 0 196 128" {...props}>
      <path d="M8 28h176v88H8Z" fill={yarn('orange')} />
      <path d="M96 30C76 16 40 16 16 22v84c26-6 60-4 80 6Z" fill={yarn('cream')} />
      <path d="M96 30c20-14 56-14 80-8v84c-26-6-60-4-80 6Z" fill={yarn('cream')} />
      <path d="M96 34v74" strokeWidth="1.9" opacity=".55" />
      {/* a flower being drawn */}
      <g strokeWidth="2" opacity=".75">
        <circle cx="54" cy="54" r="6" />
        <path d="M54 48c-8-14 8-14 0 0M60 54c14-8 14 8 0 0M54 60c8 14-8 14 0 0M48 54c-14 8-14-8 0 0" />
        <path d="M54 70v20M54 84c-8 0-10-5-10-8M54 88c8 0 10-5 10-8" />
      </g>
      <path d="M112 40h40M112 52h28" strokeWidth="1.9" strokeDasharray="5 5" opacity=".6" />
      <BallShape color={color} tail transform="translate(112 56) scale(.95)" />
      <HookShape color="blue" transform="translate(92 34) rotate(-28) scale(.7)" />
    </Art>
  );
}

/** A stitched rosette with a tick, sewn on designs the library accepted. */
export function ApprovedBadge({ color = 'mint', ...props }) {
  return (
    <Art viewBox="0 0 72 84" {...props}>
      <path d="M24 50l-8 28 11-5 7 8 5-26M48 50l8 28-11-5-7 8-5-26" fill={yarn('pink')} />
      <path
        d="M36 4c5 0 6 5 11 6s9-1 12 3-1 8 1 12 6 6 5 11-6 6-7 11 1 9-3 12-8-1-12 1-6 6-11 5-6-6-11-7-9 1-12-3 1-8-1-12-6-6-5-11 6-6 7-11-1-9 3-12 8 1 12-1 6-4 11-4Z"
        fill={yarn(color)}
      />
      <circle
        cx="36"
        cy="34"
        r="19"
        fill={yarn('cream')}
        strokeWidth="1.7"
        strokeDasharray="4 3.5"
      />
      <path d="M27 35l6.5 7L46 27" strokeWidth="4" />
    </Art>
  );
}

/** A cat asleep on a big ball of yarn: nothing new to do. */
export function SleepingCat({ color = 'pink', ...props }) {
  return (
    <Art viewBox="0 0 170 146" {...props}>
      <BallShape color={color} transform="translate(27 26) scale(1.9)" strokeWidth="1.2" />
      {/* tail, hanging down the ball */}
      <path d="M134 62c14 6 15 24 7 38" strokeWidth="14" />
      <path d="M134 62c14 6 15 24 7 38" stroke={yarn('orange')} strokeWidth="9.5" />
      {/* body */}
      <path
        d="M40 70c-2-26 22-42 52-42 32 0 54 18 52 38-1 12-14 14-28 13-26-3-52 5-76-9Z"
        fill={yarn('orange')}
      />
      <path d="M98 29c-1 6 0 10 3 14M112 32c-2 5-1 9 2 13M125 39c-3 4-3 7-1 11" opacity=".55" />
      {/* head on its paws */}
      <path d="M24 42l-1-21 16 10M66 40l3-20-17 10" fill={yarn('orange')} />
      <path
        d="M46 28c18 0 29 11 29 24 0 14-12 22-29 22s-29-8-29-22c0-13 11-24 29-24Z"
        fill={yarn('orange')}
      />
      <path d="M41 29l1 7M47 28.5v8M53 29l-1 7" strokeWidth="1.7" opacity=".55" />
      <path d="M27 51c2 4 8 4 10 0M55 51c2 4 8 4 10 0" />
      <path d="M43.5 57h5L46 60Z" fill={yarn('pink')} strokeWidth="1.7" />
      <path d="M46 60c-1 4-6 4-7 1M46 60c1 4 6 4 7 1" strokeWidth="1.7" />
      <g stroke="none" fill={yarn('pink')}>
        <ellipse cx="25" cy="59" rx="4.5" ry="2.8" />
        <ellipse cx="67" cy="59" rx="4.5" ry="2.8" />
      </g>
      <path d="M52 76c0-6 6-8 12-7s9 5 7 9-19 5-19-2Z" fill={yarn('cream')} />
      {/* zzz */}
      <path d="M80 17h8l-8 9h8M95 4h10L95 15h10" stroke="var(--muted)" />
    </Art>
  );
}

/** A basket full of crocheted hearts: the designs someone saved. */
export function WishBasket(props) {
  return (
    <Art viewBox="8 12 162 134" {...props}>
      {HEARTS.map(({ color, transform }) => (
        <g key={color} transform={transform} strokeWidth="1.1">
          <path
            d="M14 24.5C7.5 20.5 3 16.5 3 11c0-6.5 8-8.5 11-3 3-5.5 11-3.5 11 3 0 5.5-4.5 9.5-11 13.5Z"
            fill={yarn(color)}
          />
          <path
            d="M6.4 8.6l1.6 2.2 1.6-2.2M18.4 8.6l1.6 2.2 1.6-2.2M12.4 11l1.6 2.2 1.6-2.2M8.6 13.6l1.6 2.2 1.6-2.2M16.2 13.6l1.6 2.2 1.6-2.2"
            strokeWidth=".9"
            opacity=".5"
          />
        </g>
      ))}
      <BasketShape />
      <rect x="17" y="80" width="144" height="15" rx="7.5" fill={yarn('orange')} />
      <path
        d="M29 90l6-5M43 90l6-5M57 90l6-5M71 90l6-5M85 90l6-5M99 90l6-5M113 90l6-5M127 90l6-5M141 90l6-5"
        strokeWidth="1.7"
        opacity=".6"
      />
    </Art>
  );
}

const SHELVES = [
  { y: 58, colors: ['pink', 'yellow', 'mint', 'lilac', 'orange'] },
  { y: 130, colors: ['blue', 'orange', 'pink', 'yellow', 'mint'] },
];

/** Two shelves of yarn balls, as in a yarn shop. */
export function YarnShelf(props) {
  return (
    <Art viewBox="0 0 300 152" {...props}>
      {SHELVES.map(({ y, colors }) => (
        <g key={y}>
          <path d={`M34 ${y + 6}v14l-14-14M266 ${y + 6}v14l14-14`} fill={yarn('orange')} />
          {colors.map((color, i) => (
            <BallShape
              key={color}
              color={color}
              transform={`translate(${8 + i * 57} ${y - 49}) scale(.87)`}
            />
          ))}
          <rect x="3" y={y} width="294" height="9" rx="4.5" fill={yarn('cream')} />
        </g>
      ))}
    </Art>
  );
}

/** One granny square: a flower in the middle and two rounds around it. */
export function GrannySquare({ colors = ['yellow', 'pink', 'mint'], ...props }) {
  const [middle, inner, outer] = colors;
  return (
    <Art viewBox="0 0 72 72" {...props}>
      <path
        d="M10 5q6 3 13 0t13 0 13 0 13 0q5 0 5 5-3 6 0 13t0 13 0 13 0 13q0 5-5 5-6-3-13 0t-13 0-13 0-13 0q-5 0-5-5 3-6 0-13t0-13 0-13 0-13q0-5 5-5Z"
        fill={yarn(outer)}
      />
      <path
        d="M15 24v24M20.5 17v-3M57 24v24M24 15h24M24 57h24"
        stroke="#fff"
        strokeWidth="2.2"
        strokeDasharray="3 4.5"
        opacity=".75"
      />
      <rect x="20" y="20" width="32" height="32" rx="7" fill={yarn('cream')} />
      <g fill={yarn(inner)} strokeWidth="1.7">
        <circle cx="36" cy="28" r="5.5" />
        <circle cx="44" cy="36" r="5.5" />
        <circle cx="36" cy="44" r="5.5" />
        <circle cx="28" cy="36" r="5.5" />
      </g>
      <circle cx="36" cy="36" r="4.5" fill={yarn(middle)} strokeWidth="1.7" />
    </Art>
  );
}

/** The plastic clip that marks a row. */
export function StitchMarker({ color = 'orange', ...props }) {
  const clip = 'M13 31V15c0-5 3-8 7.5-8S28 10 28 15v15c0 7-4 11-9.5 11S8 37.5 8 32.5s3.5-8 7-8';
  return (
    <Art viewBox="0 0 36 48" {...props}>
      <path d={clip} strokeWidth="7.5" />
      <path d={clip} stroke={yarn(color)} strokeWidth="3.8" />
    </Art>
  );
}

/** A sewing button. (`Button` is the one people press.) */
export function SewingButton({ color = 'blue', ...props }) {
  return (
    <Art viewBox="0 0 48 48" {...props}>
      <circle cx="24" cy="24" r="19" fill={yarn(color)} />
      <circle cx="24" cy="24" r="13" strokeWidth="1.7" opacity=".5" />
      <path d="M19.5 19.5l9 9M28.5 19.5l-9 9" stroke={yarn('cream')} strokeWidth="2.6" />
      <g fill="var(--art-line)" stroke="none">
        <circle cx="19.5" cy="19.5" r="2.3" />
        <circle cx="28.5" cy="19.5" r="2.3" />
        <circle cx="19.5" cy="28.5" r="2.3" />
        <circle cx="28.5" cy="28.5" r="2.3" />
      </g>
    </Art>
  );
}

/** A pair of the plastic eyes that go into toys. */
export function SafetyEyes(props) {
  return (
    <Art viewBox="0 0 64 34" {...props}>
      {[17, 47].map((x) => (
        <g key={x}>
          <circle cx={x} cy="17" r="13" fill={yarn('cream')} />
          <circle cx={x} cy="17" r="8.5" fill="#2f2022" stroke="none" />
          <circle cx={x - 3} cy="14" r="2.5" fill="#fff" stroke="none" />
        </g>
      ))}
    </Art>
  );
}

/** A letter sealed with a heart: sending a request. */
export function Letter({ color = 'yellow', ...props }) {
  return (
    <Art viewBox="0 0 96 72" {...props}>
      <rect x="6" y="8" width="84" height="56" rx="9" fill={yarn('cream')} />
      <path d="M9 59l27-23M87 59L60 36" strokeWidth="1.7" opacity=".5" />
      <path
        d="M8 13c12 10 24 20 33 27 4 3 10 3 14 0 9-7 21-17 33-27-2-3-4-5-8-5H16c-4 0-6 2-8 5Z"
        fill={yarn(color)}
      />
      <path
        d="M48 53c-8-5-13-9.5-13-15 0-4 3-6.5 6.5-6.5 3 0 5.2 1.7 6.5 4 1.3-2.3 3.5-4 6.5-4 3.5 0 6.5 2.5 6.5 6.5 0 5.5-5 10-13 15Z"
        fill={yarn('pink')}
      />
    </Art>
  );
}

/** A thumbs up in a knitted cuff. */
export function ThumbsUp({ color = 'mint', ...props }) {
  return (
    <Art viewBox="0 0 80 80" {...props}>
      <path
        d="M28 40c8-5 12-13 13-24 0-5 4-8 8-7 6 2 7 10 4 21h13c6 0 9 5 7 10 3 3 3 7 0 10 2 4 1 8-3 9 1 5-2 9-7 9H43c-6 0-10-1-15-4Z"
        fill={yarn('cream')}
      />
      <path d="M56 40h15M56 50h16M56 59h13" strokeWidth="1.7" opacity=".6" />
      <rect x="7" y="34" width="21" height="36" rx="5" fill={yarn(color)} />
      <path d="M12 41h11M12 48h11M12 55h11M12 62h11" strokeWidth="1.7" opacity=".5" />
    </Art>
  );
}

/** A wooden shop sign hanging on yarn, with a ball of yarn painted on it. */
export function ShopSign({ color = 'pink', ...props }) {
  return (
    <Art viewBox="0 0 80 80" {...props}>
      <path d="M20 32L40 9l20 23" stroke={yarn('mint')} strokeWidth="3" />
      <circle cx="40" cy="8" r="4" fill={yarn('yellow')} />
      <rect x="6" y="30" width="68" height="42" rx="9" fill={yarn('orange')} />
      <rect x="12" y="36" width="56" height="30" rx="5" fill={yarn('cream')} strokeWidth="1.5" />
      <circle cx="28" cy="51" r="9.5" fill={yarn(color)} />
      <path d="M20 49c5-4 10-5 15-3M20 55c5-4 11-5 17-3" strokeWidth="1.5" opacity=".6" />
      <path d="M45 47h16M45 55h10" />
    </Art>
  );
}

/** A phone with a message on it: how customers reach you. */
export function Phone({ color = 'blue', ...props }) {
  return (
    <Art viewBox="0 0 80 80" {...props}>
      <rect x="20" y="5" width="40" height="70" rx="9" fill={yarn(color)} />
      <rect x="25.5" y="14" width="29" height="48" rx="3" fill={yarn('cream')} strokeWidth="1.5" />
      <path d="M36 68.5h8" />
      <path
        d="M40 48C32 42 31 38 31 35.5c0-5.5 7-6 9-1 2-5 9-4.5 9 1C49 38 48 42 40 48Z"
        fill={yarn('pink')}
      />
    </Art>
  );
}

/** A crocheted coin purse with a clasp, and a coin on its way in. */
export function CoinPurse({ color = 'pink', ...props }) {
  return (
    <Art viewBox="0 0 80 80" {...props}>
      <circle cx="54" cy="15" r="10" fill={yarn('yellow')} />
      <circle cx="54" cy="15" r="5" strokeWidth="1.5" opacity=".6" />
      <path
        d="M16 36C8 46 5 55 8 64c2 7 10 10 32 10s30-3 32-10c3-9 0-18-8-28Z"
        fill={yarn(color)}
      />
      <rect x="12" y="29" width="56" height="10" rx="5" fill={yarn('yellow')} />
      <circle cx="36" cy="27" r="4" fill={yarn('orange')} />
      <circle cx="44" cy="27" r="4" fill={yarn('orange')} />
      <path
        d="M22 48l4 4 4-4M36 48l4 4 4-4M50 48l4 4 4-4M29 60l4 4 4-4M43 60l4 4 4-4"
        strokeWidth="1.7"
        opacity=".45"
      />
    </Art>
  );
}

/** A ball of yarn with the hook in it: being made. */
export function YarnAndHook({ color = 'lilac', ...props }) {
  return (
    <Art viewBox="0 0 80 80" {...props}>
      <HookShape color="orange" transform="translate(52 -4) rotate(28) scale(.8)" />
      <BallShape color={color} tail transform="translate(-4 14)" />
    </Art>
  );
}

const POMS = [
  { color: 'pink', x: 34, y: 42, r: 24 },
  { color: 'yellow', x: 82, y: 30, r: 18 },
  { color: 'mint', x: 118, y: 52, r: 21 },
];

/** A point `radius` from the middle of a pom-pom, `turn` of the way round it. */
function around({ x, y }, radius, turn) {
  const angle = turn * 2 * Math.PI;
  return `${(x + radius * Math.cos(angle)).toFixed(1)} ${(y + radius * Math.sin(angle)).toFixed(1)}`;
}

const ENDS = Array.from({ length: 26 }, (_, i) => i);

/** The shaggy edge of a pom-pom: yarn ends, some longer than others. */
const shag = (pom) =>
  `M${ENDS.map((i) => `${around(pom, pom.r * (i % 3 ? 1.08 : 1.18), i / 26)}L${around(pom, pom.r * 0.92, (i + 0.5) / 26)}`).join('L')}Z`;

/** Its strands, all coming out of the middle. */
const strands = (pom) =>
  ENDS.map(
    (i) =>
      `M${around(pom, pom.r * (i % 2 ? 0.25 : 0.5), i / 26)}L${around(pom, pom.r * 0.8, i / 26)}`,
  ).join('');

/** Three yarn pom-poms: a small celebration. */
export function PomPoms(props) {
  return (
    <Art viewBox="0 0 148 82" {...props}>
      {POMS.map((pom) => (
        <g key={pom.color}>
          <path d={shag(pom)} fill={yarn(pom.color)} strokeWidth="1.8" />
          <path d={strands(pom)} strokeWidth="1.5" opacity=".4" />
        </g>
      ))}
    </Art>
  );
}

/** A parcel tied up with yarn: the finished piece. */
export function Parcel({ color, ...props }) {
  return (
    <Art viewBox="0 0 88 88" {...props}>
      <ParcelShape color={color} />
    </Art>
  );
}

/** An empty cloth project bag, waiting for something to make. */
export function ProjectBag({ color = 'mint', ...props }) {
  return (
    <Art viewBox="0 0 120 120" {...props}>
      <path d="M40 44C38 4 82 4 80 44" strokeWidth="8" />
      <path d="M40 44C38 4 82 4 80 44" stroke={yarn('orange')} strokeWidth="4.5" />
      <path d="M20 40h80l8 62c1 7-3 11-10 11H22c-7 0-11-4-10-11Z" fill={yarn(color)} />
      <ellipse cx="60" cy="40" rx="40" ry="8" fill={yarn('cream')} />
      <ellipse cx="60" cy="40.5" rx="32" ry="4.5" fill="var(--art-line)" fillOpacity=".55" />
      <path d="M20 54h80M16 100h88" strokeWidth="1.7" strokeDasharray="5 5" opacity=".5" />
      <path
        d="M60 92c-10-6-16-11-16-18 0-9 11-11 16-3 5-8 16-6 16 3 0 7-6 12-16 18Z"
        fill={yarn('pink')}
      />
    </Art>
  );
}

/** The mascot: a small crocheted bunny holding a ball of yarn. */
export function Mascot(props) {
  return (
    <Art viewBox="0 0 130 164" {...props}>
      <MascotShape />
    </Art>
  );
}

/** A crocheted padlock with a heart for a keyhole. */
export function Padlock({ color = 'yellow', ...props }) {
  return (
    <Art viewBox="0 0 72 84" {...props}>
      <path d="M20 42V26c0-24 32-24 32 0v16" strokeWidth="10" />
      <path d="M20 42V26c0-24 32-24 32 0v16" stroke={yarn('cream')} strokeWidth="6" />
      <rect x="7" y="37" width="58" height="42" rx="13" fill={yarn(color)} />
      <path
        d="M14 46l3 3.5 3-3.5M14 57l3 3.5 3-3.5M14 68l3 3.5 3-3.5M52 46l3 3.5 3-3.5M52 57l3 3.5 3-3.5M52 68l3 3.5 3-3.5"
        strokeWidth="1.7"
        opacity=".45"
      />
      <path
        d="M36 70c-7-4-11-7.5-11-12.5 0-6.5 8-7.5 11-2 3-5.5 11-4.5 11 2 0 5-4 8.5-11 12.5Z"
        fill={yarn('pink')}
      />
    </Art>
  );
}

const CUT = ['M5 52C16 28 30 70 52 50', 'M108 50c22 20 36-22 47 2'];

/** A strand of yarn snipped in two: something that has ended, like an old link. */
export function SnippedStrand({ color = 'pink', ...props }) {
  return (
    <Art viewBox="0 0 160 92" {...props}>
      {CUT.map((path) => (
        <g key={path}>
          <path d={path} strokeWidth="8" />
          <path d={path} stroke={yarn(color)} strokeWidth="4.5" />
        </g>
      ))}
      <path d="M52 50l8-6M53 51l9 0M52 52l7 6M108 50l-8-6M107 51l-9 0M108 52l-7 6" />
      <circle cx="67" cy="76" r="10" stroke="var(--art-line)" strokeWidth="8" />
      <circle cx="67" cy="76" r="10" stroke={yarn('mint')} strokeWidth="4.5" />
      <circle cx="93" cy="76" r="10" stroke="var(--art-line)" strokeWidth="8" />
      <circle cx="93" cy="76" r="10" stroke={yarn('mint')} strokeWidth="4.5" />
      <path d="M72 66L92 6c4 14 0 30-10 46l-5 16Z" fill={yarn('cream')} />
      <path d="M88 66L68 6c-4 14 0 30 10 46l5 16Z" fill={yarn('cream')} />
      <circle cx="80" cy="50" r="2.5" fill="var(--art-line)" />
    </Art>
  );
}

const LOOPS = [
  ['blue', 'M10 74c16-30 48-20 44-2s-34 14-26-10 40-34 54-16'],
  ['pink', 'M40 88c30 8 52-14 40-30s-34 0-22 16 44 14 56-8'],
  ['blue', 'M70 34c22-16 48-4 42 18s-36 22-32 2 40-26 58-6-4 38-20 32'],
  ['pink', 'M98 22c18-12 42 2 36 22s-30 14-24-2 30-10 42 8'],
];

/** Yarn in a knot, for when a search finds nothing. */
export function TangledYarn(props) {
  return (
    <Art viewBox="0 0 164 104" {...props}>
      {LOOPS.map(([color, d]) => (
        <g key={d}>
          <path d={d} strokeWidth="7.5" />
          <path d={d} stroke={yarn(color)} strokeWidth="4" />
        </g>
      ))}
    </Art>
  );
}

/** One to four little balls of yarn. Say the level in words next to it. */
export function YarnLevel({ level = 1, color = 'pink', ...props }) {
  return (
    <Art viewBox={`0 0 ${level * 15 + 1} 16`} {...props}>
      {Array.from({ length: level }, (_, i) => (
        <g key={i} transform={`translate(${i * 15} 0)`} strokeWidth="1.4">
          <circle cx="8" cy="8" r="6.3" fill={yarn(color)} />
          <path
            d="M3 6.5C6 4 9 3.5 12 4.5M3 10.5c3-3 7-4 11-3M6 13.5c2-2.5 4.5-3.5 7.5-3"
            opacity=".6"
          />
        </g>
      ))}
    </Art>
  );
}

/** A crocheted heart: full of stitches once `filled`, an outline until then. */
export function CrochetHeart({ filled = false, ...props }) {
  return (
    <Art viewBox="0 0 28 28" {...props}>
      <path
        d="M14 24.5C7.5 20.5 3 16.5 3 11c0-6.5 8-8.5 11-3 3-5.5 11-3.5 11 3 0 5.5-4.5 9.5-11 13.5Z"
        fill={filled ? yarn('pink') : undefined}
        stroke="currentColor"
      />
      {filled && (
        <path
          d="M6.4 8.6l1.6 2.2 1.6-2.2M18.4 8.6l1.6 2.2 1.6-2.2M12.4 11l1.6 2.2 1.6-2.2M8.6 13.6l1.6 2.2 1.6-2.2M16.2 13.6l1.6 2.2 1.6-2.2M12.4 17l1.6 2.2 1.6-2.2"
          stroke="var(--color-yarn-ink)"
          strokeWidth="1.3"
        />
      )}
    </Art>
  );
}

/** Two people talking: a heart in one bubble, dots in the other. */
export function ChatBubbles({ color = 'mint', ...props }) {
  return (
    <Art viewBox="0 0 88 72" {...props}>
      <path
        d="M14 6h38c5 0 8 3 8 8v18c0 5-3 8-8 8H28L16 50V40h-2c-5 0-8-3-8-8V14c0-5 3-8 8-8Z"
        fill={yarn(color)}
      />
      <path
        d="M33 32c-6-3.7-9.5-7-9.5-11 0-5.5 7-6.5 9.5-2 2.5-4.5 9.5-3.5 9.5 2 0 4-3.5 7.3-9.5 11Z"
        fill={yarn('pink')}
        strokeWidth="1.7"
      />
      <path
        d="M42 28h32c5 0 8 3 8 8v14c0 5-3 8-8 8h-2v9l-11-9H42c-5 0-8-3-8-8V36c0-5 3-8 8-8Z"
        fill={yarn('cream')}
      />
      <g fill="var(--art-line)" stroke="none">
        <circle cx="48" cy="43" r="2.6" />
        <circle cx="58" cy="43" r="2.6" />
        <circle cx="68" cy="43" r="2.6" />
      </g>
    </Art>
  );
}

/** A yarn label with nothing written on it yet, and a hook: something custom. */
export function BlankLabel({ color = 'pink', ...props }) {
  return (
    <Art viewBox="0 0 132 96" {...props}>
      <path d="M22 48C6 40 4 22 16 16s22 10 6 32" strokeWidth="6" />
      <path d="M22 48C6 40 4 22 16 16s22 10 6 32" stroke={yarn(color)} strokeWidth="3" />
      <path d="M30 24h80c5 0 8 3 8 8v44c0 5-3 8-8 8H30L12 66V42Z" fill={yarn('cream')} />
      <path
        d="M34 30h76c2 0 3 1 3 3v42c0 2-1 3-3 3H34"
        strokeWidth="1.5"
        strokeDasharray="4 4"
        opacity=".55"
      />
      <circle cx="25" cy="54" r="4.5" fill="var(--bg)" />
      <path d="M42 46h34M42 58h26" strokeWidth="1.7" strokeDasharray="1 5" opacity=".7" />
      <HookShape color={color} transform="translate(104 4) rotate(24) scale(.86)" />
    </Art>
  );
}
