import { CategoryIcon } from '@/components/art/index.js';
import { yarn } from '@/components/art/yarnColors.js';
import { STEP_LABEL } from './trackingText.js';

const STEPS = Object.keys(STEP_LABEL);

/** How far a request is: chain stitches up to a ball of yarn, then the thread still to crochet. */
export function RequestProgress({ status }) {
  const step = STEPS.indexOf(status) + 1;
  if (!step) return null; // declined or cancelled
  const done = `${((step - 1) / (STEPS.length - 1)) * 100}%`;
  return (
    <div className="grid gap-1">
      <div aria-hidden="true" className="relative mr-6 h-6">
        <div className="absolute inset-x-0 top-1/2 -mr-3 border-t-2 border-dashed border-stitch" />
        <div className="absolute top-1.5 left-0 h-3 bg-surface" style={{ width: done }}>
          <div className="h-full mask-chain" style={{ backgroundColor: yarn('pink') }} />
        </div>
        <span className="absolute top-0" style={{ left: done }}>
          <CategoryIcon kind="yarn" className="size-6" />
        </span>
      </div>
      <p className="text-[13px] font-medium">
        Step {step} of {STEPS.length}
      </p>
    </div>
  );
}
