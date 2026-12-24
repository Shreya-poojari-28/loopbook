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
  beginner: { label: 'Beginner', tone: 'accent', balls: 1 },
  easy: { label: 'Easy', tone: 'accent', balls: 2 },
  intermediate: { label: 'Intermediate', tone: 'warn', balls: 3 },
  advanced: { label: 'Advanced', tone: 'bad', balls: 4 },
};

export const DESIGN_STATUS = {
  draft: { label: 'Draft', tone: 'neutral' },
  published: { label: 'Published', tone: 'accent' },
  hidden: { label: 'Hidden', tone: 'bad' },
};
