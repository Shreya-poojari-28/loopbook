import { yarn } from './yarnColors.js';

/** [x, y, colour] each bit flies to. */
const BITS = [
  [-120, -46, 'pink'],
  [-84, -78, 'yellow'],
  [-40, -58, 'mint'],
  [-8, -92, 'lilac'],
  [36, -62, 'orange'],
  [78, -84, 'blue'],
  [118, -44, 'pink'],
];

/** Bits of yarn that fly out once from the middle of a `relative` parent: a celebration. */
export function YarnBurst() {
  return (
    <span aria-hidden="true" className="absolute top-1/2 left-1/2 motion-reduce:hidden">
      {BITS.map(([x, y, color]) => (
        <span
          key={`${x}${color}`}
          style={{ '--x': `${x}px`, '--y': `${y}px`, backgroundColor: yarn(color) }}
          className="absolute size-2.5 animate-burst rounded-full border border-art-line opacity-0"
        />
      ))}
    </span>
  );
}
