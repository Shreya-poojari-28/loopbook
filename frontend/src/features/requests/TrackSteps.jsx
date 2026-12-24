import {
  CoinPurse,
  Letter,
  Mascot,
  Parcel,
  StitchMarker,
  ThumbsUp,
  YarnAndHook,
} from '@/components/art/index.js';
import { yarn } from '@/components/art/yarnColors.js';
import { cn } from '@/utils/cn.js';
import { formatDate } from '@/utils/date.js';
import { STEP_LABEL, stepHelp } from './trackingText.js';

const LOOK = {
  sent: { tint: 'bg-butter', drawing: <Letter className="h-7" /> },
  accepted: { tint: 'bg-accent-soft', drawing: <ThumbsUp className="h-9" /> },
  paid: { tint: 'bg-blush', drawing: <CoinPurse className="h-9" /> },
  in_progress: { tint: 'bg-info-soft', drawing: <YarnAndHook className="h-9" /> },
  shipped: { tint: 'bg-sky', drawing: <Parcel className="h-9" /> },
  finished: { tint: 'bg-peach', drawing: <Mascot className="h-10" /> },
};

/** The yarn down to the next step: crocheted once that step is done, loose until then. */
function Strand({ worked }) {
  if (worked) {
    return (
      <span
        aria-hidden="true"
        style={{ backgroundColor: yarn('pink') }}
        className="absolute top-14 bottom-0 left-[22px] w-3 mask-chain-y"
      />
    );
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 100"
      preserveAspectRatio="none"
      className="absolute top-14 bottom-0 left-4 h-[calc(100%-56px)] w-6"
    >
      <path
        d="M12 0C-6 25 -2 45 12 50S30 75 12 100"
        fill="none"
        stroke={yarn('pink')}
        strokeWidth="2.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** The six steps on a strand of yarn, with a stitch marker at the one the request is at. */
export function TrackSteps({ request, maker }) {
  const custom = request.type === 'custom';
  const { steps } = request;
  return (
    <ol className="grid">
      {steps.map((step, i) => (
        <li
          key={step.status}
          aria-current={step.current ? 'step' : undefined}
          className="relative grid grid-cols-[56px_1fr] gap-3.5 pb-10 last:pb-0"
        >
          {i < steps.length - 1 && <Strand worked={steps[i + 1].done} />}
          <span
            className={cn(
              'relative grid size-14 place-items-center rounded-full border-2',
              step.done ? LOOK[step.status].tint : 'border-dashed bg-surface',
              step.current ? 'border-accent' : 'border-stitch',
            )}
          >
            <span className={cn(!step.done && 'opacity-45')}>{LOOK[step.status].drawing}</span>
            {step.current && <StitchMarker className="absolute -right-2.5 -bottom-2.5 h-8" />}
          </span>
          <div
            className={cn(
              'grid gap-0.5 self-start',
              step.current
                ? 'rounded-card bg-accent-soft px-3.5 py-2.5'
                : 'min-h-14 content-center',
            )}
          >
            <span className="flex flex-wrap items-baseline gap-x-2">
              <b className={cn(!step.done && 'font-medium text-muted')}>
                {STEP_LABEL[step.status]}
                {step.status === 'accepted' && custom ? ' with agreed price' : ''}
              </b>
              {step.at && <span className="text-[12.5px] text-muted">{formatDate(step.at)}</span>}
              <span className="sr-only">{step.done ? '(done)' : '(not yet)'}</span>
              {step.current && (
                <span className="ml-auto text-[12.5px] font-semibold text-accent">Now</span>
              )}
            </span>
            {step.current && (
              <span className="text-[13.5px]">{stepHelp(step.status, { maker, custom })}</span>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
