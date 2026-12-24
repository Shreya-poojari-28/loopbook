import { Art } from './Art.jsx';
import { BallShape } from './shapes.jsx';
import { yarn } from './yarnColors.js';

const eye = { r: 1.4, fill: 'var(--art-line)', stroke: 'none' };

/** Small drawings, 32 × 32, simple enough to read at the size of a line of text. */
const ICONS = {
  yarn: (_, color) => <BallShape color={color} transform="translate(-1 -1) scale(.53)" />,
  keychain: (fill) => (
    <>
      <circle cx="16" cy="8" r="5.5" />
      <path d="M16 13.5v4" />
      <path
        d="M16 30c-6-3.5-9-6.5-9-10 0-5 7-5.5 9-1.5 2-4 9-3.5 9 1.5 0 3.5-3 6.5-9 10Z"
        fill={fill}
      />
    </>
  ),
  toy: (fill) => (
    <>
      <circle cx="7.5" cy="9" r="4.5" fill={fill} />
      <circle cx="24.5" cy="9" r="4.5" fill={fill} />
      <circle cx="16" cy="18" r="11.5" fill={fill} />
      <circle cx="11.5" cy="16.5" {...eye} />
      <circle cx="20.5" cy="16.5" {...eye} />
      <path d="M13 21.5c1.5 2 4.5 2 6 0" />
    </>
  ),
  bag: (fill) => (
    <>
      <path d="M10 13v-2.5a6 6 0 0 1 12 0V13" />
      <path d="M4.5 13h23l-2 13.5c-.2 1.5-1 2.5-2.5 2.5H9c-1.5 0-2.3-1-2.5-2.5Z" fill={fill} />
      <path d="M10 19l2 2.5 2-2.5M18 19l2 2.5 2-2.5" strokeWidth="1.5" />
    </>
  ),
  top: (fill) => (
    <>
      <path
        d="M11.5 4.5c2 3 7 3 9 0L27 8l3 11-5 1.5-1.5-4.5v12h-15V16L7 20.5 2 19 5 8Z"
        fill={fill}
      />
      <path d="M8.5 24.5h15" strokeWidth="1.5" />
    </>
  ),
  blanket: (fill) => (
    <>
      <path d="M8 24v4M13.3 24v4M18.7 24v4M24 24v4" />
      <rect x="4" y="5" width="24" height="19" rx="3" fill={fill} />
      <path d="M4 11.5h24M4 17.5h24" strokeWidth="1.5" />
    </>
  ),
  hat: (fill) => (
    <>
      <path d="M5.5 22C5.5 13 9 9.5 16 9.5S26.5 13 26.5 22Z" fill={fill} />
      <circle cx="16" cy="6.5" r="3.5" fill={fill} />
      <rect x="3" y="20.5" width="26" height="7.5" rx="3.5" fill={fill} />
      <path d="M9 21v6.5M14 21v6.5M19 21v6.5M24 21v6.5" strokeWidth="1.5" />
    </>
  ),
  home: (fill) => (
    <>
      <path d="M16 17C16 9 11 5 5 6c0 7 4 11 11 11Z" fill={yarn('mint')} />
      <path d="M16 17c0-7 4-11 10-11 1 6-3 11-10 11Z" fill={yarn('mint')} />
      <path d="M7 17h18l-2.5 11c-.3 1.2-1 2-2.2 2h-8.6c-1.2 0-1.9-.8-2.2-2Z" fill={fill} />
    </>
  ),
};

/** A little drawing for a kind of design (see categoryKind). */
export function CategoryIcon({ kind = 'yarn', color = 'pink', ...props }) {
  return (
    <Art viewBox="0 0 32 32" {...props}>
      {ICONS[kind](yarn(color), color)}
    </Art>
  );
}
