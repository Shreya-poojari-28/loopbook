/** Inbox tabs, as the API groups statuses. */
export const TABS = [
  { value: 'new', label: 'New' },
  { value: 'active', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

export const readTab = (value) => (TABS.some((t) => t.value === value) ? value : 'new');

/** The one forward step for an accepted order, its button and what the toast says. */
export const NEXT_STEP = {
  accepted: { status: 'paid', label: 'Mark as paid', done: 'Marked as paid' },
  paid: { status: 'in_progress', label: 'Start making', done: 'Marked as being made' },
  in_progress: {
    status: 'shipped',
    label: 'Mark shipped or ready',
    done: 'Marked as shipped or ready',
  },
  shipped: { status: 'finished', label: 'Mark finished', done: 'Marked as finished' },
};

/** Statuses where the pattern's row tracker is useful. */
export const MAKING = new Set(['accepted', 'paid', 'in_progress']);

/** Accepted and not finished yet: how far it is matters. */
export const ACTIVE = new Set([...MAKING, 'shipped']);
