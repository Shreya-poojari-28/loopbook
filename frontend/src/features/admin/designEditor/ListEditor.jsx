import { useFieldArray, useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/index.js';
import { cn } from '@/utils/cn.js';
import { GroupError, MiniField, RowButton } from './EditorParts.jsx';

/**
 * A list of small rows (materials, chapters, abbreviations).
 * `columns`: [{ key, label, placeholder, inputProps }]; `grid`: the row's grid columns.
 * `Icon` ({ name }) draws something in front of each row; `grid` needs a column for it.
 * Enter in the last box adds a row below and moves there.
 */
export function ListEditor({ name, columns, grid, noun, addLabel, max, emptyText, blank, Icon }) {
  const { control } = useFormContext();
  const { fields, append, insert, remove } = useFieldArray({ control, name });
  const full = fields.length >= max;
  const first = columns[0].key;

  const onKeyDown = (index) => (event) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (full) return;
    insert(index + 1, blank(), { focusName: `${name}.${index + 1}.${first}` });
  };

  return (
    <div className="grid gap-2">
      {fields.length > 0 && (
        <div
          aria-hidden="true"
          className={cn('hidden gap-2 text-[12.5px] font-medium text-muted sm:grid', grid)}
        >
          {Icon && <span />}
          {columns.map((c) => (
            <span key={c.key}>{c.label}</span>
          ))}
        </div>
      )}
      {fields.length === 0 && emptyText && <p className="text-[13.5px] text-muted">{emptyText}</p>}
      <ul className="grid gap-2">
        {fields.map((field, index) => (
          <li key={field.id} className={cn('grid items-start gap-2', grid)}>
            {Icon && <Icon name={`${name}.${index}`} />}
            {columns.map((c, ci) => (
              <MiniField
                key={c.key}
                name={`${name}.${index}.${c.key}`}
                label={`${c.label} ${index + 1}`}
                placeholder={c.placeholder}
                onKeyDown={ci === columns.length - 1 ? onKeyDown(index) : undefined}
                {...c.inputProps}
              />
            ))}
            <RowButton label={`Remove ${noun} ${index + 1}`} onClick={() => remove(index)}>
              ✕
            </RowButton>
          </li>
        ))}
      </ul>
      <GroupError name={name} />
      <div>
        <Button
          size="sm"
          disabled={full}
          onClick={() => append(blank(), { focusName: `${name}.${fields.length}.${first}` })}
        >
          + {addLabel}
        </Button>
        {full && <span className="ml-2 text-[13px] text-muted">That’s the most allowed.</span>}
      </div>
    </div>
  );
}
