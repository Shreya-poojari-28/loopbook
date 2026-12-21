import { useTheme } from '@/theme/useTheme.js';
import { cn } from '@/utils/cn.js';

const OPTIONS = [
  { value: 'system', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** Segmented Auto / Light / Dark switch (Auto follows the device). */
export function ThemeToggle({ className }) {
  const { preference, setPreference } = useTheme();
  return (
    <div
      role="group"
      aria-label="Colour theme"
      className={cn('inline-flex rounded-full bg-sunk p-[3px]', className)}
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={preference === o.value}
          onClick={() => setPreference(o.value)}
          className="rounded-full px-3 py-[5px] text-[13px] font-medium text-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
