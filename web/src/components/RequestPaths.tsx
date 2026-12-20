export type BookingChoice = { laborCents: number; available: boolean };

// The price and an available time must both be verified by the booking
// adapter. The original estimate link remains usable in either case.
export function BookingLink({ choice }: { choice?: BookingChoice }) {
  if (!choice?.available || !Number.isSafeInteger(choice.laborCents) || choice.laborCents <= 0) return null;
  const price = new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: choice.laborCents % 100 ? 2 : 0,
  }).format(choice.laborCents / 100);
  return <a href="#pick-a-time" className="button booking-link">Pick a time <span>from {price}, labor</span></a>;
}
