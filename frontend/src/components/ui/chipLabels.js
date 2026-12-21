/** Wording and colour for the statuses and levels the API returns. */
export const REQUEST_STATUS = {
  sent: { label: 'Sent', tone: 'info' },
  accepted: { label: 'Accepted', tone: 'warn' },
  paid: { label: 'Paid', tone: 'warn' },
  in_progress: { label: 'In progress', tone: 'warn' },
  shipped: { label: 'Shipped', tone: 'warn' },
  finished: { label: 'Finished', tone: 'accent' },
  declined: { label: 'Declined', tone: 'bad' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
};

export const DIFFICULTY = {
  beginner: { label: 'Beginner', tone: 'accent' },
  easy: { label: 'Easy', tone: 'accent' },
  intermediate: { label: 'Intermediate', tone: 'warn' },
  advanced: { label: 'Advanced', tone: 'bad' },
};

export const DESIGN_STATUS = {
  draft: { label: 'Draft', tone: 'neutral' },
  published: { label: 'Published', tone: 'accent' },
  hidden: { label: 'Hidden', tone: 'bad' },
};
