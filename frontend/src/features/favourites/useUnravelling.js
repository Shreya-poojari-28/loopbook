import { useEffect, useState } from 'react';

const LASTS = 700; // as long as --animate-unravel

/**
 * The list with, for a moment, the place a removed card had: `[{ id, design }]`, where the
 * place has no design. The card itself is gone at once; only its yarn is still running out.
 */
export function useUnravelling(items) {
  const [seen, setSeen] = useState(items);
  const [gone, setGone] = useState(null);

  if (items !== seen) {
    setSeen(items);
    // One card fewer and the rest the same: it was removed, not another page.
    const at = items && seen ? seen.findIndex((d, i) => items[i]?.id !== d.id) : -1;
    if (
      at >= 0 &&
      items.length === seen.length - 1 &&
      items.slice(at).every((d, i) => d.id === seen[at + 1 + i].id)
    ) {
      setGone({ id: seen[at].id, at });
    }
  }

  useEffect(() => {
    if (!gone) return undefined;
    const timer = setTimeout(() => setGone(null), LASTS);
    return () => clearTimeout(timer);
  }, [gone]);

  const cards = (items ?? []).map((design) => ({ id: design.id, design }));
  // Not if it's back already, because removing it failed.
  if (gone && !cards.some((c) => c.id === gone.id)) {
    cards.splice(gone.at, 0, { id: gone.id, design: null });
  }
  return cards;
}
