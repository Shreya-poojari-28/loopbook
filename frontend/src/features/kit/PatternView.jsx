import { RowToggle, TrackerBar } from './RowTracker.jsx';
import { rowKey } from './trackerSlice.js';

const TERMS = { US: 'US crochet terms', UK: 'UK crochet terms' };

function Section({ section, index, tracker }) {
  const headingId = `pattern-section-${index}`;
  const count = tracker?.summary.sections[index];
  return (
    <section aria-labelledby={headingId} className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <h3 id={headingId} className="text-[1rem]">
          {section.title}
        </h3>
        {count?.total > 0 && (
          <span className="font-mono text-[12.5px] text-muted tabular-nums">
            {count.done}/{count.total}
            <span className="sr-only"> rows done</span>
          </span>
        )}
      </div>
      {section.rows.length ? (
        <ol className="grid">
          {section.rows.map((row, i) => (
            <li
              // Labels repeat ("Rnd 3-5" twice is allowed), so the position keeps keys unique.
              key={i}
              className="border-b border-line last:border-b-0"
            >
              <RowToggle
                row={row}
                done={tracker.done.has(rowKey(section, row))}
                disabled={!tracker.ready}
                onToggle={() => tracker.toggle(rowKey(section, row))}
              />
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-[14px] text-muted">No rows in this part.</p>
      )}
    </section>
  );
}

/**
 * Written pattern: parts with their rows (tap to tick, see useRowTracker), stitch
 * abbreviations and notes.
 */
export function PatternView({ pattern, terminology, tracker }) {
  const sections = pattern?.sections ?? [];
  const abbreviations = pattern?.abbreviations ?? [];
  const rows = sections.reduce((n, s) => n + s.rows.length, 0);

  return (
    <section
      aria-labelledby="pattern"
      className="grid gap-5 rounded-card border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="pattern" className="text-[1.15rem]">
          Written pattern
        </h2>
        {terminology && <span className="text-[13px] text-muted">{TERMS[terminology]}</span>}
      </div>

      {rows === 0 ? (
        <p className="text-muted">
          This design has no written pattern yet. Follow the video instead.
        </p>
      ) : (
        <>
          <TrackerBar tracker={tracker} />
          {sections.map((s, i) => (
            <Section key={`${i}-${s.title}`} section={s} index={i} tracker={tracker} />
          ))}
          <p className="text-[12.5px] text-muted">
            Tap a row to tick it off. Numbers in brackets are the stitch count at the end of the
            row.
          </p>
        </>
      )}

      {abbreviations.length > 0 && (
        <section aria-labelledby="abbreviations" className="grid gap-2">
          <h3 id="abbreviations" className="text-[1rem]">
            Abbreviations
          </h3>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 text-[14px]">
            {abbreviations.map((a) => (
              <div key={a.code} className="contents">
                <dt className="font-mono font-semibold">{a.code}</dt>
                <dd>{a.meaning}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {pattern?.notes && (
        <section aria-labelledby="notes" className="grid gap-1.5">
          <h3 id="notes" className="text-[1rem]">
            Notes
          </h3>
          <p className="text-[14.5px] whitespace-pre-line">{pattern.notes}</p>
        </section>
      )}
    </section>
  );
}
