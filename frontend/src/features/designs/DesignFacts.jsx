/** Design facts shared by the design page and the make kit. */

const formatHours = (h) =>
  h == null ? null : h < 1 ? `About ${Math.round(h * 60)} minutes` : `About ${h} hours`;

/** Yarn, hook, time, size and terms, leaving out what the design doesn't say. */
export function Facts({ design }) {
  const rows = [
    ['Yarn weight', design.yarnWeight],
    ['Hook', design.hookSize],
    ['Time', formatHours(design.estimatedHours)],
    ['Finished size', design.finishedSize],
    ['Terms', design.terminology && `${design.terminology} crochet terms`],
  ].filter(([, v]) => v);
  if (!rows.length) return null;
  return (
    <dl className="grid grid-cols-[max-content_1fr] gap-x-5 gap-y-2 text-[14.5px]">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Materials list with quantities. `headingId` must be unique on the page. */
export function Materials({ items, headingId = 'materials' }) {
  if (!items?.length) return null;
  return (
    <section aria-labelledby={headingId} className="grid gap-2">
      <h2 id={headingId} className="text-[1.05rem]">
        Materials
      </h2>
      <ul className="grid gap-1.5 text-[14.5px]">
        {items.map((m) => (
          <li key={m.item} className="flex justify-between gap-4 border-b border-line pb-1.5">
            <span>{m.item}</span>
            {m.quantity && <span className="shrink-0 text-muted">{m.quantity}</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
