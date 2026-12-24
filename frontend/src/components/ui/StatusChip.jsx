import { StatusIcon } from '@/components/art/index.js';
import { Chip } from './Chip.jsx';
import { DESIGN_STATUS, DIFFICULTY, REQUEST_STATUS } from './chipLabels.js';

const KINDS = { request: REQUEST_STATUS, difficulty: DIFFICULTY, design: DESIGN_STATUS };

/** <StatusChip kind="request" value="in_progress" /> → "In progress" in the right colour, with its drawing. */
export function StatusChip({ kind, value, ...props }) {
  const entry = KINDS[kind]?.[value] ?? { label: value, tone: 'neutral' };
  return (
    <Chip tone={entry.tone} {...props}>
      {kind === 'request' && REQUEST_STATUS[value] && (
        <StatusIcon status={value} className="-ml-0.5 size-4" />
      )}
      {entry.label}
    </Chip>
  );
}
