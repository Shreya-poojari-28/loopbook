import { useMemo, useState } from 'react';
import { AllDone } from './AllDone.jsx';
import { RowToggle, TrackerBar } from './RowTracker.jsx';
import { StitchText } from './StitchText.jsx';
import { glossaryFor, loadTermsPreference, saveTermsPreference } from './terms.js';
import { rowKey } from './trackerSlice.js';
import { indexAt } from './useVideoSync.js';
import { formatTime } from '@/utils/time.js';

/** US / UK switch. The pattern is converted in the browser; the stored pattern never changes. */
function TermsToggle({ written, shown, onChange }) {
  return (
    <div className="grid gap-1 sm:justify-items-end">
      <div
        role="group"
        aria-label="Crochet terms"
        className="flex w-fit rounded-full border border-line bg-sunk p-0.5 text-[13px] font-semibold"
      >
        {['US', 'UK'].map((t) => (
          <button
            key={t}
            type="button"
            aria-pressed={shown === t}
            onClick={() => onChange(t)}
            className="rounded-full px-3 py-1 text-muted aria-pressed:bg-surface aria-pressed:text-ink aria-pressed:shadow-sm"
          >
            {t} terms
          </button>
        ))}
      </div>
      <p className="text-[12px] text-muted">
        {shown === written ? `Written in ${written} terms` : `Converted from ${written} terms`}
      </p>
    </div>
  );
}

function Section({ section, index, tracker, terms, video, playing }) {
  const seconds = video ? section.videoSeconds : null;
  const headingId = `pattern-section-${index}`;
  const count = tracker?.summary.sections[index];
  return (
    <section aria-labelledby={headingId} className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3 border-b-2 border-dashed border-stitch pb-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 id={headingId} className="text-[1.15rem]">
            {section.title}
          </h3>
          {seconds != null && (
            <button
              type="button"
              onClick={() => {
                video.reveal();
                video.seek(seconds);
              }}
              aria-label={`Play the video from ${formatTime(seconds)} (${section.title})`}
              className="inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 font-mono text-[13px] text-accent hover:border-field-line"
            >
              <span aria-hidden="true">▶</span> {formatTime(seconds)}
            </button>
          )}
          {playing && (
            <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11.5px] font-semibold text-accent">
              In the video now
            </span>
          )}
        </div>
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
                text={<StitchText text={row.text} {...terms} />}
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
 * abbreviations and notes. With `video` (useVideoSync), parts that start somewhere in the
 * video get a button that plays it from there, and the part being shown is marked.
 */
export function PatternView({ pattern, terminology, tracker, video }) {
  const sections = pattern?.sections ?? [];
  const rows = sections.reduce((n, s) => n + s.rows.length, 0);
  const written = terminology === 'UK' ? 'UK' : 'US';
  const [shown, setShown] = useState(() => loadTermsPreference() ?? written);
  const choose = (t) => {
    setShown(t);
    saveTermsPreference(t);
  };
  const own = useMemo(
    () =>
      Object.fromEntries(
        (pattern?.abbreviations ?? []).map((a) => [a.code.toLowerCase(), a.meaning]),
      ),
    [pattern],
  );
  const terms = { from: written, to: shown, own };
  const glossary = useMemo(() => glossaryFor(pattern, written, shown), [pattern, written, shown]);
  // Only after the reader used the video controls: before that, time is unknown.
  const playing = video
    ? indexAt(
        sections.map((s) => s.videoSeconds),
        video.time,
      )
    : -1;

  return (
    <section
      aria-labelledby="pattern"
      className="stitched grid grid-cols-1 gap-6 rounded-panel border border-stitch bg-surface p-4 pt-5 sm:p-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="pattern" className="text-[1.35rem]">
          Written pattern
        </h2>
        {rows > 0 && <TermsToggle written={written} shown={shown} onChange={choose} />}
      </div>

      {rows === 0 ? (
        <p className="text-muted">
          This design has no written pattern yet. Follow the video instead.
        </p>
      ) : (
        <>
          <TrackerBar tracker={tracker} />
          {sections.map((s, i) => (
            <Section
              key={`${i}-${s.title}`}
              section={s}
              index={i}
              tracker={tracker}
              terms={terms}
              video={video}
              playing={playing === i}
            />
          ))}
          <div>
            <AllDone
              show={tracker.summary.total > 0 && tracker.summary.done === tracker.summary.total}
            />
            <p className="text-[13.5px] text-muted">
              Tap a row to clip a stitch marker on it. Tap or point at an underlined stitch to see
              what it means. Numbers in brackets are the stitch count at the end of the row.
            </p>
          </div>
        </>
      )}

      {glossary.length > 0 && (
        <section aria-labelledby="abbreviations" className="grid gap-2">
          <h3 id="abbreviations" className="text-[1.15rem]">
            Abbreviations{' '}
            <span className="text-[13px] font-normal text-muted">({shown} terms)</span>
          </h3>
          <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5 text-[15.5px]">
            {glossary.map((a) => (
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
          <h3 id="notes" className="text-[1.15rem]">
            Notes
          </h3>
          <p className="text-[16px] whitespace-pre-line">
            <StitchText text={pattern.notes} {...terms} />
          </p>
        </section>
      )}
    </section>
  );
}
