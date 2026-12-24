import { Art } from './Art.jsx';
import { yarn } from './yarnColors.js';

/** The parts of the design form, 32 × 32. */
const ICONS = {
  photos: (
    <>
      <path d="M11 9l2-4h6l2 4" fill={yarn('cream')} />
      <rect x="2.5" y="8.5" width="27" height="18.5" rx="4.5" fill={yarn('pink')} />
      <circle cx="16" cy="17.5" r="6" fill={yarn('cream')} />
      <circle cx="16" cy="17.5" r="2.2" fill={yarn('blue')} strokeWidth="1.5" />
    </>
  ),
  basics: (
    <>
      <path d="M12 6h15.5c1.5 0 2 .7 2 2v16c0 1.3-.5 2-2 2H12L3 16Z" fill={yarn('yellow')} />
      <circle cx="11.5" cy="16" r="1.8" fill={yarn('cream')} strokeWidth="1.5" />
      <path d="M17 12.5h8M17 19h5.5" strokeWidth="1.7" />
    </>
  ),
  materials: (
    <>
      <circle cx="11" cy="11" r="6.5" fill={yarn('mint')} />
      <circle cx="21" cy="11" r="6.5" fill={yarn('lilac')} />
      <path d="M6 9c3-1.5 6-1.5 9 .5M17 9c3-1.5 6-1.5 9 .5" strokeWidth="1.4" opacity=".6" />
      <path d="M4 15h24l-3 12H7Z" fill={yarn('cream')} />
      <rect x="2" y="13" width="28" height="4.5" rx="2.2" fill={yarn('orange')} />
    </>
  ),
  video: (
    <>
      <rect x="2.5" y="6" width="27" height="20" rx="5" fill={yarn('blue')} />
      <path d="M13 11.5l8 4.5-8 4.5Z" fill={yarn('cream')} />
    </>
  ),
  pattern: (
    <>
      <path
        d="M6 3h15l6 6v18c0 1.3-.7 2-2 2H6c-1.3 0-2-.7-2-2V5c0-1.3.7-2 2-2Z"
        fill={yarn('cream')}
      />
      <path d="M21 3v4c0 1.3.7 2 2 2h4Z" fill={yarn('lilac')} />
      <path
        d="M9 13l2 2.5 2-2.5M17 13l2 2.5 2-2.5M9 20.5l2 2.5 2-2.5M17 20.5l2 2.5 2-2.5"
        strokeWidth="1.6"
      />
    </>
  ),
  price: (
    <>
      <path d="M9 9C5 6 5 2 9 2s4 4 2 9" stroke={yarn('pink')} strokeWidth="1.8" />
      <path d="M15 6l13 0c1 0 1.5.5 1.5 1.5V20L18 30 5 17Z" fill={yarn('orange')} />
      <circle cx="24" cy="11.5" r="2" fill={yarn('cream')} strokeWidth="1.5" />
      <path d="M13 17l7 7M16.5 14l6.5 6.5" strokeWidth="1.6" opacity=".7" />
    </>
  ),
};

/** A little drawing for one part of the design form. */
export function PartIcon({ part = 'photos', ...props }) {
  return (
    <Art viewBox="0 0 32 32" {...props}>
      {ICONS[part]}
    </Art>
  );
}
