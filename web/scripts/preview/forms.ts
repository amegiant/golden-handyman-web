import { availableSlots } from "../../src/server/availability.ts";
import type { Offer } from "../../src/lib/booking.ts";

// One fictional project in the private viewer only. Recheck the same Denver
// windows at submit time with the application's ordinary availability logic.
export const samplePath = "/services/plumbing-fixtures/faucet-replacement/";
const day = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Denver", year: "numeric", month: "2-digit", day: "2-digit",
});

export function sampleOffer(path: string, now = Date.now()): Offer | undefined {
  if (path !== samplePath) return;
  const slots = availableSlots({
    startDate: day.format(now), days: 7, busy: [],
    policy: { opensAt: 9, closesAt: 17, weekdays: [1, 2, 3, 4, 5, 6], windowMinutes: 120 },
  }, now);
  return { path, slots, laborCents: 18900 };
}
