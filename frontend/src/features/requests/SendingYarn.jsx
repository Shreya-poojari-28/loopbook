import { CategoryIcon } from '@/components/art/index.js';

/** While a request is on its way: a ball of yarn rolling along its strand. */
export function SendingYarn({ sending }) {
  return (
    // Always there, so screen readers hear the text when it appears.
    <div role="status">
      {sending && (
        <div className="grid gap-1.5 pb-1">
          <div className="relative h-7.5 overflow-hidden border-b-2 border-dashed border-stitch">
            <div className="absolute inset-y-0 left-0 w-[calc(100%-28px)] motion-safe:animate-roll-along">
              <CategoryIcon
                kind="yarn"
                className="absolute bottom-0 size-7 motion-safe:animate-roll"
              />
            </div>
          </div>
          <p className="text-[13.5px] font-medium">Sending your request…</p>
        </div>
      )}
    </div>
  );
}
