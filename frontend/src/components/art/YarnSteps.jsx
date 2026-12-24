import { cn } from '@/utils/cn.js';
import { yarn } from './yarnColors.js';

/** The yarn from one step to the next: down the side on phones, across on wider screens. */
function Strand({ color, small }) {
  const line = { fill: 'none', stroke: yarn(color), strokeWidth: 4 };
  return (
    <>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 100"
        preserveAspectRatio="none"
        className={cn('absolute h-full w-6 sm:hidden', small ? 'top-8 left-5' : 'top-12 left-9')}
      >
        <path d="M12 0C-8 30 32 70 12 100" vectorEffect="non-scaling-stroke" {...line} />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 24"
        preserveAspectRatio="none"
        className={cn('absolute left-1/2 hidden h-6 w-full sm:block', small ? 'top-9' : 'top-13')}
      >
        <path d="M0 12C30-10 70 34 100 12" vectorEffect="non-scaling-stroke" {...line} />
      </svg>
    </>
  );
}

/**
 * Three numbered steps joined by a strand of yarn. Each step is `{ title, text, drawing, tint }`,
 * with `tint` a background class. `small` is for pages where the steps aren't the main thing.
 */
export function YarnSteps({ steps, color = 'pink', small = false }) {
  return (
    <ol className={cn('grid sm:grid-cols-3 sm:gap-0', small ? 'gap-3.5' : 'gap-7')}>
      {steps.map((step, i) => (
        <li
          key={step.title}
          className={cn(
            'relative grid items-center gap-4 sm:grid-cols-1 sm:content-start sm:justify-items-center sm:text-center',
            small ? 'grid-cols-[64px_1fr] sm:gap-3' : 'grid-cols-[96px_1fr]',
          )}
        >
          {i < steps.length - 1 && <Strand color={color} small={small} />}
          <div
            className={cn(
              'relative grid place-items-center rounded-full border-2 border-dashed border-stitch',
              small ? 'size-16 sm:size-24' : 'size-24 sm:size-32',
              step.tint,
            )}
          >
            {step.drawing}
          </div>
          <div className="relative grid gap-1 sm:px-5">
            <h3 className={cn('font-semibold', small ? 'text-[1rem]' : 'text-[1.1rem]')}>
              <span className="text-accent">{i + 1}.</span> {step.title}
            </h3>
            <p className={cn('text-muted', small ? 'text-[13.5px]' : 'text-[14px]')}>{step.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
