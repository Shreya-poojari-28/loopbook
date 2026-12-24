import { FactIcon, YARN_COLORS, YarnBall } from '@/components/art/index.js';

/** Design facts shared by the design page and the make kit. */

const formatHours = (h) =>
  h == null ? null : h < 1 ? `About ${Math.round(h * 60)} minutes` : `About ${h} hours`;

/** Yarn, hook, time, size and terms, leaving out what the design doesn't say. */
export function Facts({ design }) {
  const rows = [
    ['yarn', 'Yarn weight', design.yarnWeight],
    ['hook', 'Hook', design.hookSize],
    ['time', 'Time', formatHours(design.estimatedHours)],
    ['size', 'Finished size', design.finishedSize],
    ['terms', 'Terms', design.terminology && `${design.terminology} crochet terms`],
  ].filter(([, , value]) => value);
  if (!rows.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3.5 text-[14.5px]">
      {rows.map(([icon, label, value]) => (
        <div key={label} className="relative min-w-0 pl-10.5">
          <dt className="text-[13px] text-muted">
            <FactIcon kind={icon} className="absolute top-1 left-0 size-8" />
            {label}
          </dt>
          <dd className="font-medium wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Materials list with quantities. `headingId` must be unique on the page. */
export function Materials({ items, headingId = 'materials', title = 'Materials' }) {
  if (!items?.length) return null;
  return (
    <section aria-labelledby={headingId} className="grid gap-2">
      <h2 id={headingId} className="text-[1.05rem]">
        {title}
      </h2>
      <ul className="grid text-[14.5px]">
        {items.map((m, i) => (
          <li
            key={m.item}
            className="flex items-start gap-2.5 border-b-[1.5px] border-dashed border-stitch py-2 last:border-b-0"
          >
            <YarnBall color={YARN_COLORS[i % YARN_COLORS.length]} className="mt-0.5 h-4.5" />
            <span className="min-w-0 flex-1 wrap-anywhere">{m.item}</span>
            {m.quantity && <span className="max-w-[45%] text-right text-muted">{m.quantity}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
