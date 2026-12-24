import { useId } from 'react';
import { get, useFormContext } from 'react-hook-form';
import { YarnLevel } from '@/components/art/index.js';
import { DIFFICULTY_OPTIONS } from './designForm.js';

/** How hard the design is: one to four balls of yarn, always with the word. */
export function DifficultyPicker() {
  const {
    register,
    formState: { errors },
  } = useFormContext();
  const id = useId();
  const error = get(errors, 'difficulty')?.message;
  return (
    <div
      role="radiogroup"
      aria-labelledby={id}
      aria-required="true"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
      className="grid gap-[5px]"
    >
      <span id={id} className="text-[13.5px] font-medium">
        Difficulty{' '}
        <span aria-hidden="true" className="text-bad">
          *
        </span>
      </span>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {DIFFICULTY_OPTIONS.map(({ value, label }, i) => (
          <label
            key={value}
            className={`flex cursor-pointer items-center gap-2 rounded-card border bg-bg px-2.5 py-2.5 text-[14px] font-medium hover:border-accent has-checked:border-accent has-checked:bg-accent-soft sm:px-3 ${error ? 'border-bad' : 'border-field-line'}`}
          >
            <input
              type="radio"
              value={value}
              className="shrink-0 accent-accent"
              {...register('difficulty')}
            />
            <span className="grid gap-1">
              <YarnLevel level={i + 1} className="h-4 justify-self-start" />
              {label}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={`${id}-error`} className="text-[12.5px] font-medium text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
