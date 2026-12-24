/** What a shop needs before customers can find and use it, from the saved shop (or null). */
export function shopReady(shop) {
  const contact = Boolean(shop?.whatsapp || shop?.instagram);
  // The same rule as the API's list of shops: a design showing, or custom orders open.
  const offer = Boolean(
    shop?.custom?.accepting || shop?.offerings?.some((o) => o.active && o.available),
  );
  return {
    created: Boolean(shop),
    contact,
    offer,
    all: Boolean(shop) && contact && offer,
    // Shops from before the setting have no value and are listed.
    listed: shop?.listed !== false,
  };
}

/** What still keeps the shop out of the list of crocheters, in words. */
export function missingForList(shop) {
  const ready = shopReady(shop);
  return [
    !ready.contact && 'a WhatsApp number or Instagram',
    !ready.offer && 'a design that shows in your shop, or custom orders',
  ].filter(Boolean);
}
