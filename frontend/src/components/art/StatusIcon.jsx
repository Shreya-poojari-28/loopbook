import { Art } from './Art.jsx';
import { BallShape } from './shapes.jsx';
import { yarn } from './yarnColors.js';

/** Where a request is, 24 × 24: simple enough to read at the size of a chip's text. */
const ICONS = {
  sent: (
    <>
      <rect x="2" y="4.5" width="20" height="15" rx="3" fill={yarn('cream')} />
      <path d="M3 7l9 6.5L21 7" />
    </>
  ),
  accepted: (
    <>
      <circle cx="12" cy="12" r="10" fill={yarn('mint')} />
      <path d="M7 12.5l3.5 3.5L17 8.5" strokeWidth="2.6" />
    </>
  ),
  paid: (
    <>
      <circle cx="12" cy="12" r="10" fill={yarn('yellow')} />
      <circle cx="12" cy="12" r="5.5" strokeWidth="1.6" />
    </>
  ),
  in_progress: (
    <BallShape color="pink" transform="translate(-1.3 -1.3) scale(.415)" strokeWidth="4.6" />
  ),
  shipped: (
    <>
      <rect x="2.5" y="5" width="19" height="15.5" rx="3" fill={yarn('blue')} />
      <path d="M12 5v15.5M2.5 11h19" />
    </>
  ),
  finished: (
    <path
      d="M12 21C6.5 17.5 2 14 2 9c0-5.5 7-7 10-2.5C15 2 22 3.5 22 9c0 5-4.5 8.5-10 12Z"
      fill={yarn('pink')}
    />
  ),
  declined: (
    <>
      <circle cx="12" cy="12" r="10" fill={yarn('orange')} />
      <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" strokeWidth="2.6" />
    </>
  ),
  cancelled: (
    <>
      <circle cx="12" cy="12" r="10" fill={yarn('cream')} />
      <path d="M7.5 12h9" strokeWidth="2.6" />
    </>
  ),
};

/** A little drawing for a request's status. Always next to the status in words. */
export function StatusIcon({ status = 'sent', ...props }) {
  return (
    <Art viewBox="0 0 24 24" {...props}>
      {ICONS[status]}
    </Art>
  );
}
