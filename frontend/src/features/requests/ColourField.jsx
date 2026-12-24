import { useController } from 'react-hook-form';
import { Art } from '@/components/art/Art.jsx';
import { Input } from '@/components/ui/index.js';
import { hasColour, toggleColour, YARN_PICKS } from './colours.js';

/** The colour box, with yarn colours to tap instead of typing. The text is what gets sent. */
export function ColourField({ control, name, ...props }) {
  const { field } = useController({ control, name });
  return (
    <div className="grid gap-2">
      <Input optional {...props} {...field} />
      <div role="group" aria-label="Quick picks" className="flex flex-wrap gap-1.5">
        {YARN_PICKS.map((pick) => (
          <button
            key={pick.name}
            type="button"
            aria-pressed={hasColour(field.value, pick.name)}
            onClick={() => field.onChange(toggleColour(field.value, pick.name))}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-bg py-1 pr-2.5 pl-1 text-[13px] font-medium text-ink transition hover:border-field-line aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:ring-1 aria-pressed:ring-accent motion-safe:active:scale-[.97]"
          >
            <Art viewBox="0 0 16 16" className="size-5">
              <circle cx="8" cy="8" r="6.7" fill={pick.fill} strokeWidth="1.3" />
              <path
                d="M2.5 6.5C6 3.5 9.5 3 12.5 4M2.5 10.5c3-3 7-4.5 11.5-3.5M6 14c2-3 4.5-4 7.5-3.5"
                strokeWidth="1.1"
                opacity=".5"
              />
            </Art>
            {pick.name}
          </button>
        ))}
      </div>
    </div>
  );
}
