const rupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

/** 1499 → "₹1,499". Prices are whole rupees. */
export const formatRupees = (amount) => (amount == null ? '' : rupees.format(amount));
