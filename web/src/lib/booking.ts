export type Price = { path: string; laborCents: number };
export type Slot = { start: string; end: string; label: string };
export type Offer = Price & { slots: Slot[] };
export type Booking = Price & Pick<Slot, "start" | "end">;

// Public HTML can be reused after the calendar changes. Preserve an eligible
// starting price and its schema, but never put a reusable list of times in it.
export function pricePreview(offer?: Offer | null): Price | undefined {
  if (!offer || Object.keys(offer).some(key => !["path", "laborCents", "slots"].includes(key)) ||
      !Array.isArray(offer.slots) || !offer.slots.length ||
      !Number.isSafeInteger(offer.laborCents) || offer.laborCents <= 0) return;
  return { path: offer.path, laborCents: offer.laborCents };
}

export function laborPrice(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
}
