import { GrannySquare, Mascot, YarnBall, YarnBasket } from '@/components/art/index.js';

const BUNTING = [
  { at: 'top-[6%] left-[7%] -rotate-6', colors: ['yellow', 'pink', 'mint'] },
  { at: 'top-[11%] left-[30%] -rotate-2', colors: ['pink', 'blue', 'yellow'] },
  { at: 'top-[11%] left-[54%] rotate-2', colors: ['yellow', 'orange', 'lilac'] },
  { at: 'top-[6%] left-[77%] rotate-6', colors: ['orange', 'mint', 'pink'] },
];

/**
 * The bunny and the yarn basket under a string of granny squares. Drawn in the page itself
 * (no image files), so it's there as soon as the headline is.
 */
export function HeroScene() {
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-[6/5] w-full max-w-[440px]">
      <svg viewBox="0 0 440 60" className="absolute inset-x-0 top-0 w-full" fill="none">
        <path
          d="M4 8c70 46 362 46 432 0"
          stroke="var(--stitch)"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      {BUNTING.map(({ at, colors }) => (
        <GrannySquare key={at} colors={colors} className={`absolute w-[16%] ${at}`} />
      ))}
      <div className="absolute inset-x-[4%] bottom-0 h-[11%] rounded-[50%] bg-peach" />
      <YarnBasket className="absolute right-[4%] bottom-[5%] w-[60%]" />
      <Mascot className="absolute bottom-[3%] left-[5%] w-[35%]" />
      <YarnBall
        color="blue"
        className="absolute bottom-[1%] left-[42%] w-[19%] motion-safe:animate-rock"
      />
    </div>
  );
}
