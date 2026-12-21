import { useId, useState } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/index.js';
import { controlClass } from '@/components/ui/fieldStyles.js';
import { cn } from '@/utils/cn.js';
import { emptyRow, emptySection, LIMITS, rowUsed } from './designForm.js';
import { GroupError, MiniField, RowButton } from './EditorParts.jsx';
import { nextRowLabel, parseRows } from './patternText.js';

// Phones: label and stitches on one line, the instructions full width below.
// Wider screens: one line per row, under the column headings.
const ROW_GRID =
  'grid-cols-[4.5rem_5.5rem_minmax(0,1fr)_34px] [grid-template-areas:"label_count_._remove"_"text_text_text_text"] ' +
  'sm:grid-cols-[5.5rem_minmax(0,1fr)_6rem_34px] sm:[grid-template-areas:"label_text_count_remove"]';

const isBlankRow = (r) => !rowUsed(r);

/** Pasting many rows at once: "R1: 6 sc in magic ring (6)", one per line. */
function PasteRows({ onAdd, onClose, previousLabel, position }) {
  const id = useId();
  const [text, setText] = useState('');
  const rows = parseRows(text, previousLabel, position);
  return (
    <div className="grid gap-2 rounded-md border border-dashed border-field-line bg-sunk/50 p-3">
      <label htmlFor={id} className="text-[13.5px] font-medium">
        Paste rows, one per line
      </label>
      <textarea
        id={id}
        rows={5}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={'R1: 6 sc in magic ring (6)\nR2: inc x6 (12)\nR3: (sc, inc) x6 (18)'}
        className={cn(controlClass, 'resize-y font-mono text-[13.5px]')}
        aria-describedby={`${id}-hint`}
      />
      <p id={`${id}-hint`} className="text-[12.5px] text-muted">
        A label at the start (R1, Rnd 4, 2.) and a stitch count at the end in brackets are picked
        up. Lines without a label get the next number.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="primary"
          disabled={!rows.length}
          onClick={() => {
            onAdd(rows);
            setText('');
          }}
        >
          {rows.length ? `Add ${rows.length} row${rows.length === 1 ? '' : 's'}` : 'Add rows'}
        </Button>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function SectionRows({ sectionName }) {
  const { control, getValues } = useFormContext();
  const name = `${sectionName}.rows`;
  const { fields, insert, append, remove, replace } = useFieldArray({ control, name });
  const [pasting, setPasting] = useState(false);
  const full = fields.length >= LIMITS.rowsPerSection;

  const labelAt = (index) => getValues(`${name}.${index}.label`);

  const addAfter = (index) => {
    if (full) return;
    const label = nextRowLabel(labelAt(index), index + 2);
    insert(index + 1, emptyRow(label), { focusName: `${name}.${index + 1}.text` });
  };

  const onTextKey = (index) => (event) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    addAfter(index);
  };

  const addPasted = (rows) => {
    const current = getValues(name) ?? [];
    const kept = current.filter((r, i) => !(isBlankRow(r) && i === current.length - 1));
    const room = LIMITS.rowsPerSection - kept.length;
    replace([...kept, ...rows.slice(0, Math.max(0, room))]);
    setPasting(false);
  };

  const rows = getValues(name) ?? [];
  const lastUsed = [...rows].reverse().find((r) => !isBlankRow(r));

  return (
    <div className="grid gap-2">
      {fields.length > 0 && (
        <div
          aria-hidden="true"
          className={cn('hidden gap-2 text-[12.5px] font-medium text-muted sm:grid', ROW_GRID)}
        >
          <span className="[grid-area:label]">Row</span>
          <span className="[grid-area:text]">Instructions</span>
          <span className="[grid-area:count]">Stitches</span>
        </div>
      )}
      <ol className="grid gap-3 sm:gap-2">
        {fields.map((field, index) => (
          <li key={field.id} className={cn('grid items-start gap-x-2 gap-y-1.5', ROW_GRID)}>
            <MiniField
              name={`${name}.${index}.label`}
              label={`Row ${index + 1} label`}
              maxLength={20}
              className="[grid-area:label]"
            />
            <MiniField
              name={`${name}.${index}.text`}
              label={`Row ${index + 1} instructions`}
              placeholder={index === 0 ? '6 sc in magic ring' : 'Instructions'}
              onKeyDown={onTextKey(index)}
              enterKeyHint="next"
              className="[grid-area:text]"
            />
            <MiniField
              name={`${name}.${index}.stitchCount`}
              label={`Row ${index + 1} stitch count`}
              inputMode="numeric"
              placeholder="sts"
              onKeyDown={onTextKey(index)}
              className="[grid-area:count]"
            />
            <RowButton
              label={`Remove row ${index + 1}`}
              onClick={() => remove(index)}
              className="[grid-area:remove]"
            >
              ✕
            </RowButton>
          </li>
        ))}
      </ol>
      <GroupError name={name} />
      {pasting ? (
        <PasteRows
          onAdd={addPasted}
          onClose={() => setPasting(false)}
          previousLabel={lastUsed?.label ?? ''}
          position={rows.filter((r) => !isBlankRow(r)).length + 1}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            disabled={full}
            onClick={() =>
              fields.length
                ? addAfter(fields.length - 1)
                : append(emptyRow('R1'), { focusName: `${name}.0.text` })
            }
          >
            + Row
          </Button>
          <Button size="sm" variant="ghost" disabled={full} onClick={() => setPasting(true)}>
            Paste rows
          </Button>
          <span className="text-[12.5px] text-muted">
            Tip: press Enter in a row to add the next one.
          </span>
        </div>
      )}
    </div>
  );
}

function SectionCard({ index, count, hasVideo, onMove, onRemove }) {
  const name = `pattern.sections.${index}`;
  const { control } = useFormContext();
  const title = useWatch({ control, name: `${name}.title` });
  const rowCount =
    useWatch({ control, name: `${name}.rows` })?.filter((r) => !isBlankRow(r)).length ?? 0;
  const [confirming, setConfirming] = useState(false);
  const shownTitle = title?.trim() || `Part ${index + 1}`;

  return (
    <li className="grid gap-3 rounded-panel border border-line bg-bg p-3 sm:p-4">
      <div className="flex flex-wrap items-start gap-2">
        <div className="grid min-w-0 flex-1 gap-1">
          <span className="text-[12.5px] font-medium text-muted">Part name</span>
          <MiniField
            name={`${name}.title`}
            label={`Part ${index + 1} name`}
            placeholder="e.g. Head"
          />
        </div>
        {hasVideo && (
          <div className="grid w-28 gap-1">
            <span className="text-[12.5px] font-medium text-muted">Starts in video</span>
            <MiniField
              name={`${name}.videoTime`}
              label={`${shownTitle} starts in the video at`}
              placeholder="2:14"
            />
          </div>
        )}
        <div className="flex gap-0.5 self-end pb-px">
          <RowButton
            label={`Move ${shownTitle} up`}
            disabled={index === 0}
            onClick={() => onMove(index, index - 1)}
          >
            ↑
          </RowButton>
          <RowButton
            label={`Move ${shownTitle} down`}
            disabled={index === count - 1}
            onClick={() => onMove(index, index + 1)}
          >
            ↓
          </RowButton>
          <RowButton
            label={`Remove ${shownTitle}`}
            onClick={() => (rowCount ? setConfirming(true) : onRemove(index))}
          >
            ✕
          </RowButton>
        </div>
      </div>
      {confirming && (
        <div
          role="alert"
          className="flex flex-wrap items-center gap-2 rounded-md bg-bad-soft px-3 py-2 text-[14px] text-bad"
        >
          <span className="font-medium">
            Remove {shownTitle} and its {rowCount} row{rowCount === 1 ? '' : 's'}?
          </span>
          <Button size="sm" variant="danger" onClick={() => onRemove(index)}>
            Remove
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
            Keep it
          </Button>
        </div>
      )}
      <SectionRows sectionName={name} />
    </li>
  );
}

/** Written pattern: parts (sections) with numbered rows. */
export function PatternEditor() {
  const { control } = useFormContext();
  const { fields, append, move, remove } = useFieldArray({ control, name: 'pattern.sections' });
  const youtube = useWatch({ control, name: 'video.youtube' });
  const full = fields.length >= LIMITS.sections;

  return (
    <div className="grid gap-3">
      {fields.length === 0 && (
        <p className="text-[13.5px] text-muted">No written pattern yet. Add a part to start.</p>
      )}
      <ol className="grid gap-3">
        {fields.map((field, index) => (
          <SectionCard
            key={field.id}
            index={index}
            count={fields.length}
            hasVideo={Boolean(youtube?.trim())}
            onMove={move}
            onRemove={remove}
          />
        ))}
      </ol>
      <GroupError name="pattern.sections" />
      <div>
        <Button
          size="sm"
          disabled={full}
          onClick={() =>
            append(emptySection(''), { focusName: `pattern.sections.${fields.length}.title` })
          }
        >
          + Part
        </Button>
      </div>
    </div>
  );
}
