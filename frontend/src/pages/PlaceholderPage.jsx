import { useParams } from 'react-router';

/** Stand-in for a page that a later ticket builds. */
export default function PlaceholderPage({ title, ticket, children }) {
  const params = useParams();
  const shown = Object.entries(params).filter(([key]) => key !== '*');
  return (
    <section className="grid gap-3">
      <title>{`${title} · Loopbook`}</title>
      <h1>{title}</h1>
      <p className="text-muted">
        Coming in {ticket}.
        {shown.length > 0 && (
          <>
            {' '}
            {shown.map(([key, value]) => (
              <span key={key} className="mr-2 font-mono text-[13px]">
                {key}={value}
              </span>
            ))}
          </>
        )}
      </p>
      {children}
    </section>
  );
}
