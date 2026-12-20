export type Price = { path: string; laborCents: number };
export type Slot = { start: string; end: string; label: string };
export type Offer = Price & { slots: Slot[] };
export type Booking = Price & Pick<Slot, "start" | "end">;

export function laborPrice(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: cents % 100 ? 2 : 0,
  }).format(cents / 100);
}
