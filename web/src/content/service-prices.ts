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

const plumbing = "/services/plumbing-fixtures/";
const disposal = plumbing + "garbage-disposal-installation/";

/** The disposal page covers two jobs, so its first line prices both. */
export const repairPrice = (page: Pick<SitePage, "path">, prices?: ServicePrices) =>
  page.path === disposal ? prices?.get("disposal-repair") : undefined;

// Lines under the price that need more than one amount. Each appears only
// when the CRM holds every amount it mentions.
type Field = "fromCents" | "toCents" | "averageCents" | "minimumCents";
const notes: Record<string, (amount: (key: string, field?: Field) => string) => string> = {
  "/services/handyman-repairs/mirror-mounting/": amount => "Bathroom mirrors start at " + amount("bathroom-mirror") + ".",
  [plumbing + "toilet-repair-replacement/"]: amount =>
    "This is for a toilet repair. Toilet replacement starts at " + amount("toilet-replacement") +
    " and averages " + amount("toilet-replacement", "averageCents") + ".",
  [disposal]: amount =>
    "Replacing a disposal is a flat " + amount(disposal) + " when no new pipes are needed. A brand-new installation with all the piping is usually " +
    amount("disposal-new-installation") + " to " + amount("disposal-new-installation", "toCents") + ", materials included.",
};

// The scope decides these prices, so the page explains how one is set.
const estimates: Record<string, string> = {
  "/services/property-maintenance/office-shop-repairs/":
    "We look at the work and give you an estimate, then one clear flat price for the whole job. We have completed many commercial jobs.",
  "/services/renovation-property-improvements/office-renovation/":
    "We look at the space and the work, then give you an estimate before anything starts.",
};

export function priceNote(page: Pick<SitePage, "path" | "kind">, prices?: ServicePrices) {
  const path = pricePath(page, prices ?? new Map());
  if (estimates[path]) return estimates[path];
  let complete = true;
  const text = notes[path]?.((key, field = "fromCents") => {
    const cents = prices?.get(key)?.[field];
    if (!cents) complete = false;
    return cents ? money(cents) : "";
  });
  return complete ? text : undefined;
}

type Quote = { amount: string; from: string; field: Field };
const own = (amount: string): Quote => ({ amount, from: "", field: "fromCents" });

// Every amount that a service page quotes in its text. The amount in the file
// stays as the value to show while the CRM has none or cannot be read.
export const quotes: Record<string, Quote[]> = {
  [disposal]: [own("$165"), { amount: "$145", from: "disposal-repair", field: "fromCents" }],
  "/services/plumbing-fixtures/toilet-unclogging/": [own("$180")],
  "/services/plumbing-fixtures/toilet-repair-replacement/": [
    { amount: "$100", from: "old-toilet-haul-away", field: "fromCents" },
  ],
  "/services/outdoor-repairs-installations/christmas-light-installation/": [
    own("$3.50"), { amount: "$4.50", from: "christmas-lights-two-story", field: "fromCents" },
  ],
};
const minimum: Quote = { amount: "$140", from: "", field: "minimumCents" };
export const quotesFor = (path: string) => quotes[path] ?? [minimum];

const amounts = /\$\d+(?:,\d{3})*(?:\.\d+)?/g;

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
