/** Step names and what each means for the customer, on the tracking page. */
export const STEP_LABEL = {
  sent: 'Sent',
  accepted: 'Accepted',
  paid: 'Paid',
  in_progress: 'Being made',
  shipped: 'Shipped or ready',
  finished: 'Finished',
};

export function stepHelp(status, { maker, custom }) {
  switch (status) {
    case 'sent':
      return custom
        ? `${maker} has your request. Message them to agree the price and date.`
        : `${maker} has your request. Message them to confirm the details.`;
    case 'accepted':
      return `${maker} accepted. Pay using the details below or in your chat.`;
    case 'paid':
      return 'Payment received. Your piece is next in line.';
    case 'in_progress':
      return `${maker} is crocheting your piece.`;
    case 'shipped':
      return 'On its way to you, or ready to collect.';
    case 'finished':
      return 'All done. Enjoy it!';
    default:
      return '';
  }
}

export function firstName(name) {
  const first = name.replace(/[’']s\b.*$/, '').split(/\s+/)[0];
  // "The Yarn Corner" has no first name to use.
  return !first || /^(the|a|an|my)$/i.test(first) ? name : first;
}

/** "₹800 – ₹1,200", "Up to ₹700", "From ₹2,000", or null. */
export function budgetText(min, max, format) {
  if (min != null && max != null) return `${format(min)} – ${format(max)}`;
  if (max != null) return `Up to ${format(max)}`;
  if (min != null) return `From ${format(min)}`;
  return null;
}
