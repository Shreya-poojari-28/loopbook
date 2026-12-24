import { useFormContext, useWatch } from 'react-hook-form';
import { PartIcon } from '@/components/art/index.js';
import { yarn } from '@/components/art/yarnColors.js';
import { cn } from '@/utils/cn.js';

const goTo = (id) => {
  const heading = document.getElementById(`part-${id}`)?.querySelector('h2');
  heading?.focus({ preventScroll: true });
  heading?.closest('section').scrollIntoView({ block: 'start' });
};

/** The yarn to the next part: crocheted once this one is filled in, a loose thread until then. */
function Strand({ filled }) {
  const colour = filled ? { backgroundColor: yarn('pink') } : undefined;
  return (
    <>
      <span
        aria-hidden="true"
        style={colour}
        className={cn(
          'absolute left-1/2 w-full lg:hidden',
          filled ? 'top-4 h-3 mask-chain' : 'top-[21px] border-t-2 border-dashed border-stitch',
        )}
      />
      <span
        aria-hidden="true"
        style={colour}
        className={cn(
          'absolute top-6 hidden h-full lg:block',
          filled ? 'left-4 w-3 mask-chain-y' : 'left-[21px] border-l-2 border-dashed border-stitch',
        )}
      />
    </>
  );
}

function PartStep({ part, last }) {
  const { control } = useFormContext();
  const filled = part.filled(...useWatch({ control, name: part.watch }));
  return (
    <li className="relative flex-1 lg:flex-none lg:pb-4">
      {!last && <Strand filled={filled} />}
      <button
        type="button"
        onClick={() => goTo(part.id)}
        className="group relative mx-auto grid justify-items-center gap-1 rounded-card text-left lg:mx-0 lg:flex lg:items-center lg:gap-3"
      >
        <span
          className={cn(
            'relative grid size-11 shrink-0 place-items-center rounded-full border-2 transition-colors group-hover:border-accent',
            filled ? 'border-accent bg-accent-soft' : 'border-dashed border-stitch bg-surface',
          )}
        >
          <PartIcon part={part.id} className="size-6" />
          {filled && (
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className="absolute -right-1 -bottom-1 size-4"
            >
              <circle cx="8" cy="8" r="8" className="fill-accent" />
              <path
                d="M4.5 8.3l2.5 2.5 4.5-5"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="stroke-accent-ink"
              />
            </svg>
          )}
        </span>
        <span className="sr-only sm:not-sr-only">
          <span className="block text-[13.5px] font-semibold">{part.label}</span>{' '}
          <span className="block text-[12px] text-muted sm:sr-only lg:not-sr-only">
            {filled ? 'Filled in' : 'Not yet'}
          </span>
        </span>
      </button>
    </li>
  );
}

/** Which parts of the form are filled in, along a strand of yarn. Each one jumps to its part. */
export function PartsStrand({ parts }) {
  return (
    <nav aria-label="Parts of the design" className="lg:sticky lg:top-28 lg:self-start">
      <ol className="flex lg:grid">
        {parts.map((part, i) => (
          <PartStep key={part.id} part={part} last={i === parts.length - 1} />
        ))}
      </ol>
    </nav>
  );
}
