import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/index.js';
import { cn } from '@/utils/cn.js';
import { IMAGE_ACCEPT } from './cloudinaryUpload.js';
import { useImageUploads } from './useImageUploads.js';

function UploadTile({ item, onCancel, onRetry }) {
  const failed = item.status === 'error';
  return (
    <li className="grid grid-cols-[72px_minmax(0,1fr)] gap-3">
      <img
        src={item.preview}
        alt=""
        width={72}
        height={72}
        className={cn(
          'size-[72px] rounded-md border border-line bg-sunk object-cover',
          !failed && 'opacity-70',
        )}
      />
      <div className="grid content-start gap-1.5">
        <span className="truncate text-[13.5px] font-medium">{item.name}</span>
        {failed ? (
          <p className="text-[13px] font-medium text-bad">{item.error}</p>
        ) : (
          <div
            role="progressbar"
            aria-label={`Uploading ${item.name}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={item.progress}
            className="h-1.5 overflow-hidden rounded-full bg-sunk"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-200"
              style={{ width: `${Math.max(4, item.progress)}%` }}
            />
          </div>
        )}
        <div className="flex flex-wrap gap-1">
          {failed && (
            <Button size="sm" variant="ghost" onClick={() => onRetry(item.key)}>
              Try again
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            aria-label={`${failed ? 'Remove' : 'Cancel'} ${item.name}`}
            onClick={() => onCancel(item.key)}
          >
            {failed ? 'Remove' : 'Cancel'}
          </Button>
        </div>
      </div>
    </li>
  );
}

/**
 * Drag & drop (or choose) photos; each goes straight to Cloudinary with a progress bar.
 * `count`: photos already added; `max`: the limit; `onUploaded({ url, publicId, alt: '' })`.
 */
export function ImageUploader({ count, max, onUploaded, onBusyChange, className }) {
  const inputRef = useRef(null);
  const hintId = useId();
  const [dragging, setDragging] = useState(0); // a counter: dragenter/leave fire for children
  const room = Math.max(0, max - count);
  const uploads = useImageUploads({ room, onUploaded });
  const full = room - uploads.items.length <= 0;
  const busy = uploads.items.some((i) => i.status === 'uploading');
  useEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const onDrop = (event) => {
    event.preventDefault();
    setDragging(0);
    if (full) return;
    uploads.addFiles(event.dataTransfer?.files);
  };

  return (
    <div className={cn('grid gap-3', className)}>
      {uploads.items.length > 0 && (
        <ul className="grid gap-3" aria-label="Photos being uploaded">
          {uploads.items.map((item) => (
            <UploadTile
              key={item.key}
              item={item}
              onCancel={uploads.cancel}
              onRetry={uploads.retry}
            />
          ))}
        </ul>
      )}

      {!full && (
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            setDragging((n) => n + 1);
          }}
          onDragOver={(e) => e.preventDefault()}
          onDragLeave={() => setDragging((n) => Math.max(0, n - 1))}
          onDrop={onDrop}
          data-dragging={dragging > 0 || undefined}
          className={cn(
            'grid justify-items-center gap-2 rounded-panel border-2 border-dashed border-field-line px-4 py-6 text-center transition-colors',
            'data-dragging:border-accent data-dragging:bg-accent-soft',
          )}
        >
          <p className="text-[14.5px] font-medium">
            {dragging > 0 ? 'Drop to upload' : 'Drag photos here'}
          </p>
          <Button size="sm" onClick={() => inputRef.current?.click()} aria-describedby={hintId}>
            Choose photos
          </Button>
          <p id={hintId} className="text-[12.5px] text-muted">
            JPG, PNG or WebP, up to 5 MB each. {room - uploads.items.length} more can be added.
          </p>
          <input
            ref={inputRef}
            type="file"
            accept={IMAGE_ACCEPT}
            multiple
            hidden
            data-testid="photo-input"
            onChange={(e) => {
              uploads.addFiles(e.target.files);
              e.target.value = ''; // choosing the same file again still fires change
            }}
          />
        </div>
      )}

      {full && uploads.items.length === 0 && (
        <p className="text-[13px] text-muted">
          {count} of {max} photos. Remove one to add another.
        </p>
      )}

      {uploads.message && (
        <p role="alert" className="text-[13px] font-medium text-bad">
          {uploads.message}
        </p>
      )}
      <p className="sr-only" aria-live="polite">
        {busy
          ? `Uploading ${uploads.items.filter((i) => i.status === 'uploading').length} photos`
          : ''}
      </p>
    </div>
  );
}
