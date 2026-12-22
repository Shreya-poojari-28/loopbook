import { useId, useState } from 'react';
import { niceTicks, plural, weekLabel } from './chartScale.js';

const PLOT_HEIGHT = 180;

function tooltipText(w) {
  return `${plural(w.requests, 'request')}${w.custom ? `, ${w.custom} custom` : ''}`;
}

/**
 * Requests per week as columns (one series, so no legend). Hover or focus a column for its
 * numbers; the table below has them all. The newest week and the busiest are labelled.
 */
export function RequestsChart({ weeks }) {
  const titleId = useId();
  const [active, setActive] = useState(null);
  const ticks = niceTicks(Math.max(...weeks.map((w) => w.requests), 0));
  const top = ticks.at(-1);
  const busiest = weeks.reduce((b, w, i) => (w.requests > (weeks[b]?.requests ?? -1) ? i : b), 0);
  const last = weeks.length - 1;
  const labelled = new Set([last, ...(weeks[busiest]?.requests ? [busiest] : [])]);
  // Every other (or third) week on the x-axis, always including the newest.
  const every = weeks.length > 8 ? (weeks.length > 16 ? 3 : 2) : 1;

  return (
    <figure aria-labelledby={titleId} className="grid gap-3">
      <figcaption id={titleId} className="grid gap-0.5">
        <span className="font-semibold">Requests per week</span>
        <span className="text-[13px] text-muted">
          Last {weeks.length} weeks, Monday to Sunday (India time)
        </span>
      </figcaption>

      <div className="grid grid-cols-[auto_1fr] gap-x-2 pt-3">
        {/* y-axis ticks */}
        <div className="relative text-right" style={{ height: PLOT_HEIGHT }} aria-hidden="true">
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-0 -translate-y-1/2 text-[11.5px] text-muted tabular-nums"
              style={{ bottom: `${(t / top) * 100}%` }}
            >
              {t.toLocaleString('en-IN')}
            </span>
          ))}
        </div>

        <div className="relative" style={{ height: PLOT_HEIGHT }}>
          {/* hairline grid, solid */}
          {ticks.map((t) => (
            <div
              key={t}
              aria-hidden="true"
              className="absolute inset-x-0 border-t border-line"
              style={{ bottom: `${(t / top) * 100}%` }}
            />
          ))}
          <ol className="absolute inset-0 flex items-end gap-0.5" aria-label="Weeks">
            {weeks.map((w, i) => {
              const pct = top ? (w.requests / top) * 100 : 0;
              const on = active === i;
              const name = `Week of ${weekLabel(w.weekStart)}: ${tooltipText(w)}`;
              return (
                <li key={w.weekStart} className="relative flex h-full flex-1 justify-center">
                  <button
                    type="button"
                    aria-label={name}
                    className="group relative flex h-full w-full cursor-default items-end justify-center outline-none"
                    onPointerEnter={() => setActive(i)}
                    onPointerLeave={() => setActive((a) => (a === i ? null : a))}
                    onFocus={() => setActive(i)}
                    onBlur={() => setActive((a) => (a === i ? null : a))}
                  >
                    <span
                      className={`block w-full max-w-6 rounded-t-[4px] bg-accent transition-opacity group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-accent ${active != null && !on ? 'opacity-60' : ''}`}
                      style={{ height: `${pct}%`, minHeight: w.requests ? 2 : 0 }}
                    />
                    {labelled.has(i) && w.requests > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute text-[11.5px] font-semibold text-ink"
                        style={{ bottom: `calc(${pct}% + 4px)` }}
                      >
                        {w.requests}
                      </span>
                    )}
                  </button>
                  {on && (
                    <span
                      role="tooltip"
                      className={`pointer-events-none absolute z-10 rounded-md border border-line bg-surface px-2.5 py-1.5 text-[12.5px] whitespace-nowrap shadow-md ${i > weeks.length / 2 ? 'right-0' : 'left-0'}`}
                      style={{ bottom: `calc(${pct}% + 22px)` }}
                    >
                      <b className="block text-[14px] text-ink">{plural(w.requests, 'request')}</b>
                      <span className="text-muted">
                        Week of {weekLabel(w.weekStart)}
                        {w.custom ? ` · ${w.custom} custom` : ''}
                      </span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>

        {/* x-axis labels */}
        <div />
        <div className="flex gap-0.5 pt-1.5" aria-hidden="true">
          {weeks.map((w, i) => (
            <span
              key={w.weekStart}
              className="flex-1 text-center text-[11.5px] whitespace-nowrap text-muted"
            >
              {(last - i) % every === 0 ? weekLabel(w.weekStart) : ''}
            </span>
          ))}
        </div>
      </div>

      <details className="text-[13.5px]">
        <summary className="w-fit cursor-pointer text-muted hover:text-ink">
          Show as a table
        </summary>
        <table className="mt-2 w-full max-w-sm text-left">
          <thead>
            <tr className="border-b border-line text-muted">
              <th className="py-1 font-medium">Week of</th>
              <th className="py-1 text-right font-medium">Requests</th>
              <th className="py-1 text-right font-medium">Custom</th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((w) => (
              <tr key={w.weekStart} className="border-b border-line/60">
                <td className="py-1">{weekLabel(w.weekStart)}</td>
                <td className="py-1 text-right tabular-nums">{w.requests}</td>
                <td className="py-1 text-right tabular-nums">{w.custom}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
