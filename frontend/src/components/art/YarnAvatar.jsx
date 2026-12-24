import { cn } from '@/utils/cn.js';
import { Art } from './Art.jsx';
import { yarn, yarnFor } from './yarnColors.js';

/**
 * A person's picture: a ball of yarn in their own colour with their initial. `seed` (their id)
 * picks the colour. Decorative, so put their name next to it.
 */
export function YarnAvatar({ name, seed = name, className }) {
  const initial = [...(name?.trim() ?? '')][0]?.toUpperCase() ?? '?';
  return (
    <span
      aria-hidden="true"
      className={cn(
        'relative grid shrink-0 place-items-center font-display font-semibold text-yarn-ink',
        className,
      )}
    >
      <Art viewBox="0 0 40 40" className="absolute inset-0 size-full">
        <circle cx="20" cy="20" r="18" fill={yarn(yarnFor(seed ?? ''))} />
        {/* Strands only near the edge, so the initial stays clear. */}
        <path
          d="M5 12C12 5 22 3 31 7M3 18C8 10 15 6 23 5M35 28c-7 7-17 9-26 5M37 22c-5 8-12 12-20 13"
          strokeWidth="1.4"
          opacity=".5"
        />
      </Art>
      <span className="relative">{initial}</span>
    </span>
  );
}
