import { cn } from '@/utils/cn.js';

const ROLES = [
  { value: 'customer', label: 'Customer', sub: 'I want something made' },
  { value: 'crocheter', label: 'Crocheter', sub: 'I make and sell' },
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
              'rounded-card grid cursor-pointer gap-0.5 border px-2 py-2.5 text-center text-sm font-semibold',
              'has-focus-visible:outline-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2',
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
            {r.label}
            <span className="text-muted text-xs font-normal">{r.sub}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
