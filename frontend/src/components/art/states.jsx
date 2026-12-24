import { Art } from './Art.jsx';
import { BallShape, HookShape, MascotShape } from './shapes.jsx';
import { yarn } from './yarnColors.js';

/** Drawings for the in-between screens: lost, loading, waking up, offline, went wrong. */

function Strand({ d, color, width = 4.5 }) {
  return (
    <>
      <path d={d} strokeWidth={width + 3.6} />
      <path d={d} stroke={yarn(color)} strokeWidth={width} />
    </>
  );
}

/** The bunny lost in tangled yarn (page not found). */
export function LostInYarn(props) {
  return (
    <Art viewBox="0 0 230 184" {...props}>
      <Strand color="lilac" d="M58 128C24 96 4 122 20 142s44 0 28-22-46 6-34 30" />
      <Strand color="yellow" d="M172 124c30-34 54-10 40 14s-46 4-32-18 46-2 38 26" />
      <MascotShape transform="translate(50 6)" />
      <Strand color="pink" d="M88 60C72 40 74 16 90 14s18 24 0 34" />
      <Strand
        color="lilac"
        d="M14 150c18 26 44 6 62-6s40-10 58 2 34 26 50 10-2-34-18-22 2 38 30 34"
      />
      <Strand color="yellow" d="M218 146c-8 26-40 30-66 22s-50-16-74-4-46 12-54 2" />
    </Art>
  );
}

/** A row of stitches with one that slipped off the hook (something went wrong). */
export function DroppedStitch({ color = 'mint', ...props }) {
  return (
    <Art viewBox="0 0 150 112" {...props}>
      <HookShape transform="translate(134 6) rotate(90)" />
      <Strand color={color} width={5} d="M26 50c-8-16-6-38 3-38s11 22 3 38" />
      <Strand color={color} width={5} d="M50 50c-8-16-6-38 3-38s11 22 3 38" />
      <path
        d="M20 46h46c5 0 5 14 12 14s7-14 12-14h40c5 0 8 3 8 8v44c0 5-3 8-8 8H20c-5 0-8-3-8-8V54c0-5 3-8 8-8Z"
        fill={yarn(color)}
      />
      <path
        d="M22 62l6 7 6-7M42 62l6 7 6-7M98 62l6 7 6-7M118 62l6 7 6-7M22 80l6 7 6-7M42 80l6 7 6-7M98 80l6 7 6-7M118 80l6 7 6-7"
        opacity=".55"
      />
      <Strand color="pink" width={5} d="M66 100c10 0 3-34 13-34s2 34 12 34" />
    </Art>
  );
}

/** A ball of yarn being wound (loading). Still for people who prefer less motion. */
export function WindingBall({ color = 'pink', ...props }) {
  return (
    <Art viewBox="0 0 112 66" {...props}>
      <path d="M34 8c22-6 34 14 50 10s14-10 24-8" strokeWidth="6.5" />
      <path d="M34 8c22-6 34 14 50 10s14-10 24-8" stroke={yarn(color)} strokeWidth="3" />
      <path
        d="M34 8c22-6 34 14 50 10s14-10 24-8"
        strokeWidth="3"
        strokeDasharray="1.5 6.5"
        strokeLinecap="butt"
        opacity=".6"
        className="motion-safe:animate-feed"
      />
      <BallShape color={color} className="origin-[32px_32px] motion-safe:animate-wind" />
    </Art>
  );
}

/** A ball of yarn fast asleep (the server is waking up). */
export function SleepyBall({ color = 'lilac', ...props }) {
  return (
    <Art viewBox="0 0 84 66" {...props}>
      <BallShape color={color} transform="translate(0 2)" />
      <path d="M17 36c2 4 8 4 10 0M37 36c2 4 8 4 10 0M29 43c1 2.5 5 2.5 6 0" strokeWidth="2.6" />
      <g stroke="none" fill={yarn('pink')}>
        <ellipse cx="17" cy="44" rx="4" ry="2.5" />
        <ellipse cx="47" cy="44" rx="4" ry="2.5" />
      </g>
      <path d="M57 18h7l-7 8h7M69 4h9l-9 10h9" stroke="var(--muted)" strokeWidth="2.6" />
    </Art>
  );
}

/** A strand of yarn with its plug pulled out (no connection). */
export function Unplugged({ color = 'blue', ...props }) {
  return (
    <Art viewBox="0 0 112 48" {...props}>
      <Strand color={color} d="M5 36c10 4 10-16 24-12" />
      <Strand color={color} d="M107 12c-10-4-10 16-24 12" />
      <path d="M46 19h7M46 29h7" strokeWidth="3" />
      <path d="M28 14h12c4 0 6 3 6 6v8c0 3-2 6-6 6H28Z" fill={yarn('cream')} />
      <path d="M84 14H72c-4 0-6 3-6 6v8c0 3 2 6 6 6h12Z" fill={yarn('cream')} />
      <path d="M56 10l-2-5M61 9l2-5M56 38l-2 5M61 39l2 5" stroke="var(--muted)" />
    </Art>
  );
}
