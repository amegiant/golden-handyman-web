import type { CheerioAPI } from "cheerio";
import type { ServicePrice, ServicePrices } from "../lib/service-price.ts";
import { money } from "../lib/service-price.ts";
import type { SitePage } from "./types";

const assembly = "/services/assembly-home-safety/";
const tv = "/tv-mounting-in-the-denver-area/";

// A brand page describes the same job for one maker, so it has the price of that job.
const brandJobs: Record<string, string> = {
  "academy-sports-assembly": "gym-equipment-assembly",
  "dicks-sporting-goods-assembly": "gym-equipment-assembly",
  "closetmaid-installation": "closet-installation",
  "sunjoy-gazebo-assembly": "gazebo-pergola-assembly",
  "weber-grill-assembly": "grill-assembly",
};
const brands = /^(?:amazon|article|ashley|bobs|bush|costco|crate-and-barrel|ikea|lowes|macys|office-depot|pottery-barn|sams-club|sauder|target|walmart|wayfair|west-elm)-/;

/** The page whose price in the CRM applies to this page. */
export function pricePath({ path, kind }: Pick<SitePage, "path" | "kind">, known: ServicePrices) {
  const name = path.split("/").at(-2)!;
  if (path.startsWith(tv)) return tv;
  if (path.startsWith(assembly)) {
    if (Object.hasOwn(brandJobs, name)) return assembly + brandJobs[name] + "/";
    if (brands.test(name) && name !== "ikea-pax-assembly") return assembly + "furniture-assembly/";
  }
  // A city page keeps the last part of the address of the metro-wide service.
  if (kind === "city-service") return [...known.keys()].find(key => key.endsWith("/" + name + "/")) ?? path;
  return path;
}

export function servicePrice(page: Pick<SitePage, "path" | "kind">, prices?: ServicePrices): ServicePrice | undefined {
  return prices?.get(pricePath(page, prices));
}

type Quote = { amount: string; from: string; field: "fromCents" | "minimumCents" };
const own = (amount: string): Quote => ({ amount, from: "", field: "fromCents" });

// Every amount that a service page quotes in its text. The amount in the file
// stays as the value to show while the CRM has none or cannot be read.
export const quotes: Record<string, Quote[]> = {
  "/services/plumbing-fixtures/toilet-unclogging/": [own("$180")],
  "/services/plumbing-fixtures/toilet-repair-replacement/": [
    { amount: "$150", from: "old-toilet-haul-away", field: "fromCents" },
  ],
  "/services/outdoor-repairs-installations/christmas-light-installation/": [
    own("$3.50"), { amount: "$4.50", from: "christmas-lights-two-story", field: "fromCents" },
  ],
};
const minimum: Quote = { amount: "$140", from: "", field: "minimumCents" };
export const quotesFor = (path: string) => quotes[path] ?? [minimum];

const amounts = /\$\d[\d,]*(?:\.\d+)?/g;

/** Put the current CRM amounts into the copy. Words, headings and links stay as written. */
export function placePrices($: CheerioAPI, page: SitePage, prices?: ServicePrices) {
  if (!prices?.size) return;
  const values = new Map<string, string>();
  for (const { amount, from, field } of quotesFor(page.path)) {
    const cents = (from ? prices.get(from) : servicePrice(page, prices))?.[field];
    if (cents) values.set(amount, money(cents));
  }
  if (!values.size) return;
  $("*").contents().each((_, node) => {
    if (node.type !== "text" || !node.data.includes("$")) return;
    node.data = node.data.replace(amounts, amount => values.get(amount) ?? amount);
  });
}
