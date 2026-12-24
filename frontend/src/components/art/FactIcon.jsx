import { Art } from './Art.jsx';
import { BallShape } from './shapes.jsx';
import { yarn } from './yarnColors.js';

/** What a design needs, 32 × 32: drawn for the size of a line or two of text. */
const ICONS = {
  yarn: <BallShape color="pink" transform="translate(-1 -1) scale(.53)" strokeWidth="3.4" />,
  hook: (
    <g transform="rotate(40 16 16)">
      <path
        d="M14 18V5.5C14 3 15 1.5 16.5 1.5c1.8 0 2.9 1.6 2.5 4l-1.5-1V18Z"
        fill={yarn('cream')}
      />
      <rect x="12.5" y="16" width="7" height="14.5" rx="3.5" fill={yarn('lilac')} />
    </g>
  ),
  button: (
    <>
      <circle cx="16" cy="16" r="12.5" fill={yarn('blue')} />
      <circle cx="16" cy="16" r="8.5" strokeWidth="1.5" opacity=".6" />
      <path d="M13 13v.1M19 13v.1M13 19v.1M19 19v.1" strokeWidth="3" />
    </>
  ),
  time: (
    <>
      <circle cx="16" cy="16" r="12.5" fill={yarn('yellow')} />
      <circle cx="16" cy="16" r="8.5" fill={yarn('cream')} strokeWidth="1.5" />
      <path d="M16 11.5V16l3 2" />
    </>
  ),
  size: (
    <>
      <rect x="2.5" y="10" width="27" height="12" rx="3" fill={yarn('mint')} />
      <path d="M8 10v5M13.3 10v3.5M18.7 10v5M24 10v3.5" strokeWidth="1.6" />
    </>
  ),
  terms: (
    <>
      <path d="M16 8c-3-2.5-7-3-12.5-2.5v19C9 24 13 24.5 16 27Z" fill={yarn('blue')} />
      <path d="M16 8c3-2.5 7-3 12.5-2.5v19C23 24 19 24.5 16 27Z" fill={yarn('cream')} />
      <path d="M7 12l2.5 3 2.5-3M20 12l2.5 3 2.5-3M20 18l2.5 3 2.5-3" strokeWidth="1.5" />
    </>
  ),
};

/** A little drawing for one fact about a design: yarn, hook, button, time, size or terms. */
export function FactIcon({ kind = 'yarn', ...props }) {
  return (
    <Art viewBox="0 0 32 32" {...props}>
      {ICONS[kind]}
    </Art>
  );
}
