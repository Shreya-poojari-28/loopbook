import { useEffect, useId, useRef } from 'react';
import { PHOTO_LIMITS, photoProblem } from './customForm.js';

let nextId = 0;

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
      <ul className="flex flex-wrap gap-2.5">
        {photos.map((photo, i) => (
          <li key={photo.id} className="relative">
            <img
              src={photo.url}
              alt={`Reference photo ${i + 1}: ${photo.file.name}`}
              className="size-24 rounded-card border border-line object-cover"
            />
            <button
              type="button"
              onClick={() => remove(photo)}
              aria-label={`Remove ${photo.file.name}`}
              className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full border border-line bg-surface text-[15px] leading-none text-ink shadow-sm hover:border-bad hover:text-bad"
            >
              ×
            </button>
          </li>
        ))}
        {photos.length < PHOTO_LIMITS.files && (
          <li>
            <label
              htmlFor={inputId}
              className="grid size-24 cursor-pointer place-content-center rounded-card border-2 border-dashed border-line text-center text-[13px] text-muted hover:border-accent hover:text-ink has-[:focus-visible]:border-accent"
            >
              <span aria-hidden="true" className="text-[22px] leading-none">
                +
              </span>
              Add photo
              <input
                id={inputId}
                type="file"
                accept={PHOTO_LIMITS.types.join(',')}
                multiple
                onChange={add}
                className="sr-only"
              />
            </label>
          </li>
        )}
      </ul>
      {error && (
        <p id={errorId} role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}
    </fieldset>
  );
}
