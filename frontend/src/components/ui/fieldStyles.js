import { cn } from '@/utils/cn.js';

/** Shared look of text inputs, textareas and selects. */
export const controlClass = cn(
  'w-full min-w-0 rounded-md border border-field-line bg-bg px-[11px] py-[9px] text-[15px] text-ink',
  'placeholder:text-muted disabled:cursor-not-allowed disabled:opacity-60',
  'aria-invalid:border-bad aria-invalid:outline-bad',
);
