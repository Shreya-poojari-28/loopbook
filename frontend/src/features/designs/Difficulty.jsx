import { YarnLevel } from '@/components/art/index.js';
import { DIFFICULTY } from '@/components/ui/chipLabels.js';

/** How hard a design is: one to four balls of yarn, and the word. */
export function Difficulty({ level }) {
  const entry = DIFFICULTY[level];
  if (!entry) return null;
  return (
    <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap">
      <YarnLevel level={entry.balls} className="h-3 sm:h-3.5" />
      <span>{entry.label}</span>
    </span>
  );
}
