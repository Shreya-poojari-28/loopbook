import { CrochetHook, Parcel } from '@/components/art/index.js';
import { cn } from '@/utils/cn.js';

const ROLES = [
  {
    value: 'customer',
    label: 'Customer',
    sub: 'I want something made',
    drawing: <Parcel className="h-7" />,
  },
  {
    value: 'crocheter',
    label: 'Crocheter',
    sub: 'I make and sell',
    drawing: <CrochetHook color="pink" className="h-7 rotate-[24deg]" />,
  },
];

/** "I am a" choice as a radio group (arrow keys move between the two). */
export function RoleChoice({ value, onChange, name = 'role' }) {
  return (
    <fieldset className="grid gap-[5px]">
      <legend className="mb-[5px] text-[13.5px] font-medium">I am a</legend>
      <div className="grid grid-cols-2 gap-2">
        {ROLES.map((r) => (
          <label
            key={r.value}
            className={cn(
              'grid cursor-pointer content-start gap-0.5 rounded-card border px-2 py-2.5 text-center text-sm font-semibold transition-colors',
              'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent',
              value === r.value
                ? 'border-accent bg-accent-soft text-ink'
                : 'border-line bg-bg hover:border-field-line',
            )}
          >
            <input
              type="radio"
              name={name}
              value={r.value}
              checked={value === r.value}
              onChange={() => onChange(r.value)}
              className="sr-only"
            />
            <span className="flex items-center justify-center gap-2">
              {r.drawing}
              {r.label}
            </span>{' '}
            <span className="text-xs font-normal text-muted">{r.sub}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
