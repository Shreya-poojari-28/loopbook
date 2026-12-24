import { Mascot } from '@/components/art/index.js';
import { YarnBurst } from '@/components/art/YarnBurst.jsx';

/** Under the pattern once every row is ticked. The live region is always there, so it's read out. */
export function AllDone({ show }) {
  return (
    <div role="status">
      {show && (
        <div className="mb-6 flex items-center gap-4 rounded-panel bg-accent-soft px-4 py-4 sm:px-6">
          <span className="relative shrink-0">
            <YarnBurst />
            <Mascot className="relative h-24" />
          </span>
          <div className="grid gap-0.5">
            <p className="font-display text-[1.25rem] font-semibold">You finished every row!</p>
            <p>Weave in the ends, then admire what you made.</p>
          </div>
        </div>
      )}
    </div>
  );
}
