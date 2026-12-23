const CUSTOMER_LINKS = [
  { to: '/crocheters', label: 'Crocheters' },
  { to: '/designs', label: 'Designs' },
];

/** Main links in the app bar for each kind of visitor. `end` = only exact matches are current. */
export const NAV_LINKS = {
  guest: CUSTOMER_LINKS,
  customer: CUSTOMER_LINKS,
  crocheter: [
    { to: '/inbox', label: 'Inbox' },
    { to: '/shop/designs', label: 'My designs' },
    { to: '/designs', label: 'Design library' },
    { to: '/shop/settings', label: 'My shop' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/reviews', label: 'Reviews' },
    { to: '/admin/designs', label: 'Designs' },
    { to: '/designs', label: 'Library' },
  ],
};

export const ROLE_LABEL = { customer: 'Customer', crocheter: 'Crocheter', admin: 'Admin' };
