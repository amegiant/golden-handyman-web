import { expect, it, vi } from "vitest";
import { availableSlots, approvedPrices } from "./availability";
import { offers, readOffers } from "./booking";

const path = "/services/plumbing-fixtures/garbage-disposal-installation/";
const now = Date.parse("2026-03-07T15:01:00Z");
const schedule = {
  startDate: "2026-03-07", days: 3, policy: { weekdays: [1, 6], opensAt: 8, closesAt: 16, windowMinutes: 120 },
  busy: [
    { start: "2026-03-07T18:59:00Z", end: "2026-03-07T19:01:00Z", extra: "discard" },
    { start: "2026-03-09T16:00:00Z", end: "2026-03-09T18:00:00Z" },
  ],
};

it("uses Denver calendar days, correct DST offsets, exact boundaries and partial overlaps", () => {
  const slots = availableSlots(schedule, now);
  expect(slots.map(slot => slot.start)).toEqual([
    "2026-03-07T21:00:00.000Z", "2026-03-09T14:00:00.000Z", "2026-03-09T18:00:00.000Z", "2026-03-09T20:00:00.000Z",
  ]);
  expect(slots[1]!.label).toContain("8:00 AM");
  expect(slots[1]!.end).toBe("2026-03-09T16:00:00.000Z");
  expect(JSON.stringify(slots)).not.toContain("discard");
  const fall = availableSlots({ ...schedule, startDate: "2026-10-31", busy: [] }, Date.parse("2026-10-31T09:00Z"));
  expect(fall.at(0)?.start).toBe("2026-10-31T14:00:00.000Z");
  expect(fall.at(-1)?.start).toBe("2026-11-02T21:00:00.000Z");
});

it("fails closed on missing, broken, overlong or stale calendars", () => {
  for (const raw of [null, {}, { ...schedule, days: 30 }, { ...schedule, busy: [{}] },
    { ...schedule, busy: [{ start: "bad", end: "bad" }] }, { ...schedule, startDate: "2026-03-06" },
    { ...schedule, policy: { ...schedule.policy, windowMinutes: 0 } }]) {
    expect(availableSlots(raw, now)).toEqual([]);
  }
});

it("rejects ambiguous, hidden, invalid and external prices", () => {
  const item = { path, laborCents: 123, visible: true };
  for (const items of [[item, item], [{ path, laborCents: 123 }], [{ ...item, laborCents: -1 }], [{ ...item, visible: false }],
    [{ ...item, path: "https://example.invalid/" }], [{ ...item, laborCents: 1.2 }]]) {
    expect(approvedPrices({ items })).toEqual([]);
  }
});

it("returns only the selected local service or eligible directory entries and hides outages", async () => {
  const read = vi.fn(async (key: string) => key === "prices" ? {
    items: [{ path, laborCents: 123, visible: true, internal: "discard" }, { path: "/contact/", laborCents: 123, visible: true }],
  } : schedule);
  const expected = [{ path, laborCents: 123, slots: availableSlots(schedule, now) }];
  expect(await readOffers(path, read, () => now)).toEqual(expected);
  expect(read.mock.calls).toEqual([["prices"], ["availability?days=14"]]);
  expect(await readOffers("/book-online/", read, () => now)).toEqual(expected);
  expect(await readOffers("/contact/", read)).toEqual([]);
  expect(await readOffers(path, async () => { throw new Error("offline"); })).toEqual([]);
  vi.stubEnv("CRM_PUBLIC_READS", "off");
  try {
    const transport = vi.fn();
    expect(await offers(path, true, transport)).toEqual([]);
    expect(transport).not.toHaveBeenCalled();
  } finally { vi.unstubAllEnvs(); }
});
