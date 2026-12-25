import { laborPrice } from "./booking.ts";

// The wording is fixed here as well as in the CRM, so a feed can never put
// other text, an hourly rate included, beside an amount.
export const priceUnits = [
  "per item", "per wardrobe", "per rack", "per lock", "per detector", "per TV", "per shelf",
  "per picture", "per mirror", "per window", "per small patch", "per room", "per linear foot",
  "per sq. ft.", "per door", "per handle", "per stop", "per screen", "per unit", "per visit",
] as const;

export type ServicePrice = {
  fromCents: number;
  unit: (typeof priceUnits)[number] | null;
  averageCents: number | null;
  minimumCents: number | null;
};
export type ServicePrices = ReadonlyMap<string, ServicePrice>;

export const money = laborPrice;

// A minimum order says something new only while it is above the starting price.
export function shownMinimum({ fromCents, minimumCents }: ServicePrice) {
  return minimumCents && minimumCents > fromCents ? minimumCents : null;
}
