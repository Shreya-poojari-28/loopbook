import { useFieldArray, useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/index.js';
import { imageUrl } from '@/utils/cloudinary.js';
import { GroupError, MiniField } from './EditorParts.jsx';

/**
 * The design's photos: alt text, cover choice and removal. Removed photos are deleted from
 * Cloudinary when the design is saved. Uploading new ones comes with the photo uploader (FE-11).
 */
export function PhotoList() {
  const { control } = useFormContext();
  const { fields, move, remove } = useFieldArray({ control, name: 'images' });

  return (
    <div className="grid gap-3">
      {fields.length === 0 ? (
        <p className="rounded-md border border-dashed border-field-line px-3 py-4 text-[13.5px] text-muted">
          No photos yet. Uploading arrives with the photo uploader; until then you can save this as
          a draft.
        </p>
      ) : (
        <ul className="grid gap-3">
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
                  placeholder="e.g. Mustard crochet bear with round ears"
                  maxLength={200}
                />
                <div className="flex flex-wrap gap-1">
                  {index > 0 && (
                    <Button size="sm" variant="ghost" onClick={() => move(index, 0)}>
                      Make cover
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => remove(index)}>
                    Remove
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <GroupError name="images" />
    </div>
  );
}
