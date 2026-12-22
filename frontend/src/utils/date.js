const short = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });
const long = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** "20 Dec", or "20 Dec 2025" when it isn't this year. '' for no date. */
export function formatDate(value, now = new Date()) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return (date.getFullYear() === now.getFullYear() ? short : long).format(date);
}
