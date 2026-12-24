import { useWatch } from 'react-hook-form';
import { Awning, ScallopEdge, YarnAvatar } from '@/components/art/index.js';
import { YARN_TINTS, yarnFor } from '@/components/art/yarnColors.js';

const TAG =
  'max-w-full truncate rounded-full border border-stitch bg-surface px-2.5 py-0.5 text-[12px] font-semibold';

/** The shop's banner in small, following what's typed. The colour comes from the shop link. */
export function ShopPreview({ control, designs }) {
  const [displayName, handle, city, bio, instagram, accepting] = useWatch({
    control,
    name: ['displayName', 'handle', 'city', 'bio', 'instagram', 'custom.accepting'],
  }).map((v) => (typeof v === 'string' ? v.trim() : v));
  const seed = handle.toLowerCase();
  const color = yarnFor(seed);
  const tint = YARN_TINTS[color];
  const insta = instagram.replace(/^@/, '');

  return (
    <section aria-labelledby="preview-title" className="grid gap-2">
      <h2 id="preview-title" className="text-[1.05rem]">
        How customers see it
      </h2>
      <div>
        <Awning color={color} className="relative h-6" />
        <div
          className={`-mt-2 grid justify-items-center gap-2 bg-stitches px-4 pt-6 pb-3 text-center ${tint.bg}`}
        >
          <YarnAvatar name={displayName} seed={seed} className="size-16 text-[1.7rem]" />
          <div className="grid max-w-full min-w-0 gap-0.5">
            <p className="text-[11px] font-semibold tracking-[.08em] wrap-anywhere text-muted uppercase">
              Crochet shop{city && ` · ${city}`}
            </p>
            <p className="font-display text-[1.25rem] leading-tight font-semibold wrap-anywhere">
              {displayName || 'Your shop name'}
            </p>
          </div>
          {bio && (
            <p className="max-w-full rounded-l-2xl rounded-r-md border border-stitch bg-surface px-3 py-1.5 text-left text-[13px]">
              <span className="line-clamp-3 wrap-anywhere whitespace-pre-line">{bio}</span>
            </p>
          )}
          <div className="flex max-w-full flex-wrap justify-center gap-1.5">
            {insta && <span className={TAG}>@{insta}</span>}
            <span className={TAG}>
              {designs} {designs === 1 ? 'design' : 'designs'}
            </span>
            {accepting && <span className={TAG}>Takes custom orders</span>}
          </div>
        </div>
        <ScallopEdge className={tint.text} />
      </div>
    </section>
  );
}
