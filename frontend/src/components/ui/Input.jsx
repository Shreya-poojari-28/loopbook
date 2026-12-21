import { cn } from '@/utils/cn.js';
import { Field } from './Field.jsx';
import { controlClass } from './fieldStyles.js';

/** Text input with label, hint and error. Passes `ref` and the rest to <input> (React Hook Form friendly). */
export function Input({ label, hint, error, required, optional, className, ...props }) {
  return (
    <Field {...{ label, hint, error, required, optional, className }}>
      {(fieldProps) => <input className={controlClass} {...fieldProps} {...props} />}
    </Field>
  );
}

export function Textarea({
  label,
  hint,
  error,
  required,
  optional,
  className,
  rows = 4,
  ...props
}) {
  return (
    <Field {...{ label, hint, error, required, optional, className }}>
      {(fieldProps) => (
        <textarea rows={rows} className={cn(controlClass, 'resize-y')} {...fieldProps} {...props} />
      )}
    </Field>
  );
}

/** `options`: [{ value, label }]; `placeholder` adds an empty first choice. */
export function Select({
  label,
  hint,
  error,
  required,
  optional,
  className,
  options = [],
  placeholder,
  ...props
}) {
  return (
    <Field {...{ label, hint, error, required, optional, className }}>
      {(fieldProps) => (
        <select className={controlClass} {...fieldProps} {...props}>
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}
