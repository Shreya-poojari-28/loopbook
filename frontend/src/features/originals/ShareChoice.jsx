import { useId } from 'react';
import { Alert } from '@/components/ui/index.js';

function Option({ value, title, hint, register }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-card border border-line p-3 has-checked:border-accent has-checked:bg-accent-soft/40">
      <input type="radio" value={value} className="mt-1 accent-accent" {...register('share')} />
      <span className="grid gap-0.5 text-[14px]">
        <b className="font-semibold">{title}</b>
        <span className="text-[12.5px] text-muted">{hint}</span>
      </span>
    </label>
  );
}

/** "Who can see it?": only my shop, or shared with the library (after an admin review). */
export function ShareChoice({ design, register }) {
  const id = useId();
  if (design?.review === 'pending') {
    return (
      <Alert tone="info">
        Waiting for the admin’s review to join the library. Until then it’s only in your shop.
        Changing it later sends it back for review.
      </Alert>
    );
  }
  if (design?.review === 'approved') {
    return (
      <Alert tone="success">
        In the library. Other crocheters can offer it, always credited to you. Changes go back to
        the admin for review.
      </Alert>
    );
  }
  return (
    <div role="radiogroup" aria-labelledby={id} className="grid gap-2">
      <span id={id} className="text-[13.5px] font-medium">
        Who can see it?
      </span>
      {design?.review === 'rejected' && (
        <Alert tone="info">
          The admin didn’t add it to the library
          {design.reviewReason ? `: “${design.reviewReason}”` : '.'} You can change it and share it
          again.
        </Alert>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <Option
          value="shop"
          title="Only my shop"
          hint="Live in your shop right away."
          register={register}
        />
        <Option
          value="library"
          title="Share with the library"
          hint="An admin checks it first. Other crocheters can then offer it, credited to you."
          register={register}
        />
      </div>
    </div>
  );
}
