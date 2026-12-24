import { useEffect, useId, useRef } from 'react';
import { yarn } from '@/components/art/yarnColors.js';
import { cn } from '@/utils/cn.js';
import { PHOTO_LIMITS, photoProblem } from './customForm.js';

let nextId = 0;

const PEGS = ['pink', 'yellow', 'blue'];
const TILTS = ['-rotate-2', 'rotate-1', '-rotate-1'];
const FRAME = 'block rounded-sm border bg-surface p-1.5 pb-5';

/** One place on the strand: a peg, and a photo or an empty frame hanging from it. */
function Pegged({ place, children }) {
  return (
    <li className={cn('relative origin-top pt-2.5', TILTS[place])}>
      {children}
      <span
        aria-hidden="true"
        style={{ backgroundColor: yarn(PEGS[place]) }}
        className="absolute top-0 left-1/2 h-6 w-2.5 -translate-x-1/2 rounded-sm border-[1.5px] border-art-line"
      />
    </li>
  );
}

/**
 * Up to 3 reference photos, chosen on this device and sent with the form (not uploaded
 * on their own). `photos` is [{ id, file, url }] with object URLs for the previews;
 * the parent keeps the list, this frees the URLs of photos removed or left behind.
 */
export function RefPhotoPicker({ photos, onChange, error, onProblem }) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();
  const latest = useRef(photos);
  useEffect(() => {
    latest.current = photos;
  }, [photos]);
  useEffect(() => () => latest.current.forEach((p) => URL.revokeObjectURL(p.url)), []);

  const add = (event) => {
    const files = [...event.target.files];
    event.target.value = ''; // so the same file can be picked again after removing it
    const room = PHOTO_LIMITS.files - photos.length;
    const problems = [];
    const added = [];
    for (const file of files) {
      const problem = photoProblem(file);
      if (problem) problems.push(problem);
      else if (added.length >= room) problems.push(`Add at most ${PHOTO_LIMITS.files} photos`);
      else added.push({ id: (nextId += 1), file, url: URL.createObjectURL(file) });
    }
    onProblem([...new Set(problems)].join('. ') || null);
    if (added.length) onChange([...photos, ...added]);
  };

  const remove = (photo) => {
    URL.revokeObjectURL(photo.url);
    onProblem(null);
    onChange(photos.filter((p) => p !== photo));
  };

  return (
    <fieldset className="grid gap-1.5" aria-describedby={`${hintId}${error ? ` ${errorId}` : ''}`}>
      <legend className="mb-1.5 text-[14px] font-medium">
        Reference photos <span className="font-normal text-muted">(optional)</span>
      </legend>
      <p id={hintId} className="text-[13px] text-muted">
        Up to 3 · JPG, PNG or WebP · 5 MB each. Photos of what you’d like, or of the colours.
      </p>
      <div className="relative max-w-[380px] pt-2.5">
        <svg
          aria-hidden="true"
          viewBox="0 0 100 20"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-1.5 h-5 w-full"
        >
          <path
            d="M0 2C25 20 75 20 100 2"
            fill="none"
            stroke={yarn('mint')}
            strokeWidth="3.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <ul className="relative grid grid-cols-3 gap-3">
          {photos.map((photo, i) => (
            <Pegged key={photo.id} place={i}>
              <span className={cn(FRAME, 'border-line shadow-lift')}>
                <img
                  src={photo.url}
                  alt={`Reference photo ${i + 1}: ${photo.file.name}`}
                  className="aspect-square w-full bg-sunk object-cover"
                />
              </span>
              <button
                type="button"
                onClick={() => remove(photo)}
                aria-label={`Remove ${photo.file.name}`}
                className="absolute top-1 -right-2 grid size-7 place-items-center rounded-full border border-line bg-surface text-[15px] leading-none text-ink shadow-sm hover:border-bad hover:text-bad"
              >
                ×
              </button>
            </Pegged>
          ))}
          {photos.length < PHOTO_LIMITS.files && (
            <Pegged place={photos.length}>
              <label
                htmlFor={inputId}
                className={cn(
                  FRAME,
                  'cursor-pointer border-dashed border-field-line text-center text-[13px] text-muted hover:border-accent hover:text-ink has-[:focus-visible]:border-accent has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent',
                )}
              >
                <span className="grid aspect-square w-full place-content-center bg-sunk pt-3 leading-tight sm:pt-0">
                  <span aria-hidden="true" className="text-[22px] leading-none">
                    +
                  </span>
                  Add photo
                </span>
                <input
                  id={inputId}
                  type="file"
                  accept={PHOTO_LIMITS.types.join(',')}
                  multiple
                  onChange={add}
                  className="sr-only"
                />
              </label>
            </Pegged>
          )}
        </ul>
      </div>
      {error && (
        <p id={errorId} role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}
    </fieldset>
  );
}
