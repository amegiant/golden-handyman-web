import type { Price, Slot } from "../lib/booking.ts";
import { hasTimeRate } from "../lib/price-policy.ts";

const timeZone = "America/Denver";
const local = new Intl.DateTimeFormat("en-CA", {
  timeZone, year: "numeric", month: "2-digit", day: "2-digit",
  hourCycle: "h23", hour: "2-digit", minute: "2-digit",
});
const date = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", month: "short", day: "numeric" });
const time = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", minute: "2-digit" });

function wallClock(instant: number) {
  const p = Object.fromEntries(local.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(p.year!, p.month! - 1, p.day, p.hour, p.minute);
}

// Resolve the offset for each local day, including changes across DST.
function instant(wall: number) {
  const day = wall + 6 * 3600_000;
  const value = wall + (day - wallClock(day));
  return wallClock(value) === wall ? value : undefined;
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function integer(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;
}

function timestamp(value: unknown) {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(value)) return NaN;
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) return NaN;
  const normalized = new Date(ms).toISOString();
  return normalized === value || normalized.replace(".000Z", "Z") === value ? ms : NaN;
}

export function availableSlots(raw: unknown, now: number): Slot[] {
  if (!record(raw) || !record(raw.policy) || !Array.isArray(raw.busy) ||
      !integer(raw.days, 1, 14) || typeof raw.startDate !== "string") return [];
  const { opensAt, closesAt, windowMinutes, weekdays } = raw.policy;
  if (!integer(opensAt, 0, 23) || !integer(closesAt, opensAt + 1, 24) ||
      !integer(windowMinutes, 15, 1440) || !Array.isArray(weekdays) ||
      !weekdays.every(d => integer(d, 0, 6))) return [];
  const startOfDay = timestamp(raw.startDate + "T00:00:00Z");
  const today = Math.floor(wallClock(now) / 86400_000) * 86400_000;
  if (!Number.isFinite(startOfDay) || startOfDay !== today) return [];
  const busy: { start: number; end: number }[] = [];
  for (const item of raw.busy) {
    if (!record(item)) return [];
    const start = timestamp(item.start);
    const end = timestamp(item.end);
    if (!(start < end)) return [];
    busy.push({ start, end });
  }
  const slots: Slot[] = [];
  for (let i = 0; i < raw.days; i++) {
    const day = startOfDay + i * 86400_000;
    if (!weekdays.includes(new Date(day).getUTCDay())) continue;
    for (let m = opensAt * 60; m + windowMinutes <= closesAt * 60; m += windowMinutes) {
      const start = instant(day + m * 60_000);
      const end = instant(day + (m + windowMinutes) * 60_000);
      if (!start || !end || end - start !== windowMinutes * 60_000 || start <= now ||
          busy.some(b => b.start < end && b.end > start)) continue;
      slots.push({
        start: new Date(start).toISOString(), end: new Date(end).toISOString(),
        label: date.format(start) + " · " + time.format(start) + " – " + time.format(end),
      });
    }
  }
  return slots;
}

export function approvedPrices(raw: unknown): Price[] {
  // Only the allow-listed price feed is eligible. Discard extra fields and
  // ambiguous entries instead of picking the first price for a duplicate.
  if (!record(raw) || !Array.isArray(raw.items)) return [];
  const entries = new Map<string, number>();
  for (const item of raw.items) {
    if (!record(item) || typeof item.path !== "string" || !/^\/(?:[a-z0-9-]+\/)+$/.test(item.path)) continue;
    const valid = integer(item.laborCents, 1, Number.MAX_SAFE_INTEGER) && item.visible === true && !hasTimeRate(item);
    entries.set(item.path, entries.has(item.path) || !valid ? 0 : Number(item.laborCents));
  }
  return Array.from(entries, ([path, laborCents]) => ({ path, laborCents })).filter(p => p.laborCents);
}
