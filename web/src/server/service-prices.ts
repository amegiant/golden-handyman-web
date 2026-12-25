import { isService, type SitePage } from "@/content/types";
import { priceUnits, type ServicePrice, type ServicePrices } from "@/lib/service-price";
import { only, publicFeed, record } from "./site-api";

const cents = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0 && value <= 100_000_000;
const optional = (value: unknown): value is number | null => value === null || cents(value);

// Only checked amounts and known units reach the page. A doubtful row is left
// out, and the page then reads as it did before prices came from the CRM.
export function publicPrices(raw: unknown): ServicePrices | undefined {
  if (!record(raw) || !Array.isArray(raw.items)) return;
  const prices = new Map<string, ServicePrice>();
  const repeated = new Set<string>();
  for (const item of raw.items.slice(0, 500)) {
    if (!record(item) || !only(item, ["key", "fromCents", "toCents", "unit", "averageCents", "minimumCents", "flat"]) ||
        typeof item.key !== "string" || !/^(?:\/(?:[a-z0-9-]+\/)+|[a-z-]+)$/.test(item.key)) continue;
    const unit = item.unit === null ? null : priceUnits.find(name => name === item.unit);
    const { key, fromCents, toCents, averageCents, minimumCents, flat } = item;
    if (unit === undefined || !cents(fromCents) || !optional(toCents) || !optional(averageCents) || !optional(minimumCents) ||
        typeof flat !== "boolean" || (toCents !== null && toCents < fromCents) || (averageCents !== null && (flat || averageCents < fromCents))) continue;
    if (prices.has(key)) repeated.add(key);
    prices.set(key, { fromCents, toCents, unit, averageCents, minimumCents, flat });
  }
  for (const key of repeated) prices.delete(key);
  return prices;
}

export async function servicePrices(page: SitePage, transport = fetch) {
  if (!isService(page.kind)) return;
  return publicPrices(await publicFeed("service-prices", undefined, transport));
}
