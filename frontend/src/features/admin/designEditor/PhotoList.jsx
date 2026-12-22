import { useFieldArray, useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/index.js';
import { ImageUploader } from '@/features/uploads/ImageUploader.jsx';
import { imageUrl } from '@/utils/cloudinary.js';
import { LIMITS } from './designForm.js';
import { GroupError, MiniField } from './EditorParts.jsx';

/**
 * The design's photos: upload, alt text, cover choice and removal. Removed photos are deleted
 * from Cloudinary when the design is saved. `onUploadingChange(true)` while uploads run.
 */
export function PhotoList({ onUploadingChange }) {
  const { control } = useFormContext();
  const { fields, append, move, remove } = useFieldArray({ control, name: 'images' });

  return (
    <div className="grid gap-3">
      {fields.length > 0 && (
        <ul className="grid gap-3" aria-label="Photos">
          {fields.map((photo, index) => (
            <li key={photo.id} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3">
              <img
                src={imageUrl(photo.url, { width: 144, height: 144 })}
                alt=""
                width={72}
                height={72}
                className="size-[72px] rounded-md border border-line bg-sunk object-cover"
              />
              <div className="grid gap-1.5">
                <span className="flex items-center gap-2 text-[12.5px] font-medium text-muted">
                  {index === 0 ? 'Cover photo · alt text' : `Photo ${index + 1} · alt text`}
                </span>
                <MiniField
                  name={`images.${index}.alt`}
                  label={`Alt text for photo ${index + 1}`}
                  placeholder="Describe the photo, e.g. Mustard crochet bear with round ears"
                  maxLength={200}
                />
                <div className="flex flex-wrap gap-1">
                  {index > 0 && (
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Make photo ${index + 1} the cover`}
                      onClick={() => move(index, 0)}
                    >
                      Make cover
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Remove photo ${index + 1}`}
                    onClick={() => remove(index)}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ImageUploader
        count={fields.length}
        max={LIMITS.images}
        onUploaded={(image) => append(image, { shouldFocus: false })}
        onBusyChange={onUploadingChange}
      />
      <GroupError name="images" />
    </div>
  );
}
