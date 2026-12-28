import type { CheerioAPI } from "cheerio";
import type { ServicePrice, ServicePrices } from "../lib/service-price.ts";
import { money, shownMinimum } from "../lib/service-price.ts";
import { questionFields } from "./questions.ts";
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

// The owner asked on December 27, 2026 to name the starting price and the visit
// minimum in the answer to "How much does ... cost in Denver?". The answer in the
// file stays whole after that sentence, and the amounts come only from the CRM.
const costQuestion = /^How much (?:does|will) (.+?) (?:cost in Denver|in Denver cost|cost)\?$/;

// The owner approves every page separately (December 27, 2026). The sentence shows
// only on the pages in this list. Add an address after his yes to that page, and
// its date in content/updates.json.
export const approvedAnswers = new Set<string>([
  "/services/assembly-home-safety/academy-sports-assembly/",
  "/services/assembly-home-safety/amazon-furniture-assembly/",
  "/services/assembly-home-safety/article-furniture-assembly/",
  "/services/assembly-home-safety/ashley-furniture-assembly/",
  "/services/assembly-home-safety/baby-furniture-assembly/",
  "/services/assembly-home-safety/basketball-hoop-assembly/",
  "/services/assembly-home-safety/bed-frame-assembly/",
  "/services/assembly-home-safety/bobs-furniture-assembly/",
  "/services/assembly-home-safety/bush-furniture-assembly/",
  "/services/assembly-home-safety/cabinet-child-locks/",
  "/services/assembly-home-safety/closet-installation/",
  "/services/assembly-home-safety/closetmaid-installation/",
  "/services/assembly-home-safety/costco-furniture-assembly/",
  "/services/assembly-home-safety/crate-and-barrel-furniture-assembly/",
  "/services/assembly-home-safety/desk-assembly/",
  "/services/assembly-home-safety/dicks-sporting-goods-assembly/",
  "/services/assembly-home-safety/dresser-assembly/",
  "/services/assembly-home-safety/furniture-anti-tip-anchoring/",
  "/services/assembly-home-safety/furniture-assembly/",
  "/services/assembly-home-safety/game-table-assembly/",
  "/services/assembly-home-safety/gazebo-pergola-assembly/",
  "/services/assembly-home-safety/grill-assembly/",
  "/services/assembly-home-safety/gym-equipment-assembly/",
  "/services/assembly-home-safety/ikea-furniture-assembly/",
  "/services/assembly-home-safety/ikea-pax-assembly/",
  "/services/assembly-home-safety/lowes-assembly/",
  "/services/assembly-home-safety/macys-furniture-assembly/",
  "/services/assembly-home-safety/murphy-bed-assembly-installation/",
  "/services/assembly-home-safety/office-depot-furniture-assembly/",
  "/services/assembly-home-safety/playset-assembly/",
  "/services/assembly-home-safety/pottery-barn-furniture-assembly/",
  "/services/assembly-home-safety/prefabricated-shed-assembly/",
  "/services/assembly-home-safety/sams-club-assembly/",
  "/services/assembly-home-safety/sauder-furniture-assembly/",
  "/services/assembly-home-safety/smoke-detector-installation/",
  "/services/assembly-home-safety/sofa-assembly/",
  "/services/assembly-home-safety/sunjoy-gazebo-assembly/",
  "/services/assembly-home-safety/target-furniture-assembly/",
  "/services/assembly-home-safety/trampoline-assembly/",
  "/services/assembly-home-safety/walmart-furniture-assembly/",
  "/services/assembly-home-safety/wardrobe-assembly/",
  "/services/assembly-home-safety/wayfair-furniture-assembly/",
  "/services/assembly-home-safety/weber-grill-assembly/",
  "/services/assembly-home-safety/west-elm-furniture-assembly/",
  "/services/doors-window-screens/deadbolt-installation/",
  "/services/doors-window-screens/door-closer-installation/",
  "/services/doors-window-screens/door-handle-replacement/",
  "/services/doors-window-screens/door-hinge-replacement/",
  "/services/doors-window-screens/door-stop-installation/",
  "/services/doors-window-screens/door-weatherstripping-replacement/",
  "/services/doors-window-screens/sticking-door-adjustment/",
  "/services/doors-window-screens/window-screen-mesh-replacement/",
  "/services/drywall-repair/",
  "/services/handyman-repairs/baseboard-installation/",
  "/services/handyman-repairs/bath-shower-caulking/",
  "/services/handyman-repairs/blind-installation/",
  "/services/handyman-repairs/curtain-rod-installation/",
  "/services/handyman-repairs/house-number-installation/",
  "/services/handyman-repairs/interior-painting/",
  "/services/handyman-repairs/laminate-lvp-installation/",
  "/services/handyman-repairs/mailbox-installation/",
  "/services/handyman-repairs/mirror-mounting/",
  "/services/handyman-repairs/picture-hanging/",
  "/services/handyman-repairs/shelf-installation/",
  "/services/kitchen-bathroom-fittings/bathroom-accessory-mounting/",
  "/services/kitchen-bathroom-fittings/cabinet-handle-replacement/",
  "/services/kitchen-bathroom-fittings/cabinet-hinge-adjustment/",
  "/services/kitchen-bathroom-fittings/dishwasher-installation/",
  "/services/kitchen-bathroom-fittings/over-the-range-microwave-installation/",
  "/services/kitchen-bathroom-fittings/range-hood-installation/",
  "/services/kitchen-bathroom-fittings/shower-curtain-rod-installation/",
  "/services/outdoor-repairs-installations/christmas-light-installation/",
  "/services/outdoor-repairs-installations/deck-repair-painting-staining/",
  "/services/outdoor-repairs-installations/fence-repair/",
  "/services/outdoor-repairs-installations/gate-repair/",
  "/services/outdoor-repairs-installations/small-debris-removal/",
  "/services/plumbing-fixtures/bidet-attachment-installation/",
  "/services/plumbing-fixtures/faucet-replacement/",
  "/services/plumbing-fixtures/garbage-disposal-installation/",
  "/services/plumbing-fixtures/showerhead-replacement/",
  "/services/plumbing-fixtures/sink-drains-minor-clogs/",
  "/services/plumbing-fixtures/toilet-repair-replacement/",
  "/services/plumbing-fixtures/under-sink-reverse-osmosis-installation/",
  "/services/plumbing-fixtures/vanity-installation/",
  "/services/property-maintenance/office-painting/",
  "/services/property-maintenance/office-shelving-signs-boards/",
  "/services/property-maintenance/recurring-property-maintenance/",
  "/services/property-maintenance/rental-turnover-repairs/",
  "/services/renovation-property-improvements/fence-painting/",
  "/services/renovation-property-improvements/interior-door-installation/",
  "/services/renovation-property-improvements/selective-demolition/",
  "/services/renovation-property-improvements/wall-texture-finishing/",
  "/services/tv-entertainment-setup/cable-concealment-soundbar-installation/",
  "/services/tv-entertainment-setup/mantel-floating-shelf-installation/",
  "/tv-mounting-in-the-denver-area/",
  "/tv-mounting-in-the-denver-area/lg-tv-mounting/",
  "/tv-mounting-in-the-denver-area/samsung-tv-mounting/",
  "/tv-mounting-in-the-denver-area/sanus-tv-mount-installation/",
  "/tv-mounting-in-the-denver-area/sony-bravia-tv-mounting/",
  "/tv-mounting-in-the-denver-area/tcl-tv-mounting/",
]);

// On these pages the sentence names the city too: "Desk assembly in Denver starts at $100".
export const namesDenver = new Set<string>([
  "/services/assembly-home-safety/desk-assembly/",
  "/services/assembly-home-safety/furniture-anti-tip-anchoring/",
  "/services/assembly-home-safety/furniture-assembly/",
  "/services/assembly-home-safety/murphy-bed-assembly-installation/",
  "/services/assembly-home-safety/office-depot-furniture-assembly/",
  "/services/assembly-home-safety/prefabricated-shed-assembly/",
  "/services/assembly-home-safety/smoke-detector-installation/",
  "/services/doors-window-screens/deadbolt-installation/",
  "/services/doors-window-screens/door-weatherstripping-replacement/",
  "/services/handyman-repairs/bath-shower-caulking/",
  "/services/handyman-repairs/curtain-rod-installation/",
  "/services/handyman-repairs/interior-painting/",
  "/services/handyman-repairs/picture-hanging/",
  "/services/handyman-repairs/shelf-installation/",
  "/services/kitchen-bathroom-fittings/dishwasher-installation/",
  "/services/outdoor-repairs-installations/fence-repair/",
  "/services/outdoor-repairs-installations/gate-repair/",
  "/services/outdoor-repairs-installations/small-debris-removal/",
  "/services/plumbing-fixtures/faucet-replacement/",
  "/services/plumbing-fixtures/garbage-disposal-installation/",
  "/services/plumbing-fixtures/showerhead-replacement/",
  "/tv-mounting-in-the-denver-area/",
]);

// ChatGPT already names the garage rack page, so the owner keeps its answer.
// The unclogging answer opens with its flat price.
const keptAnswers = new Set([
  assembly + "overhead-garage-storage-rack-installation/", plumbing + "toilet-unclogging/",
]);

// The price covers a part of what the question names.
const pricedJobs: Record<string, string> = {
  [assembly + "costco-furniture-assembly/"]: "Costco furniture assembly",
  [assembly + "lowes-assembly/"]: "Lowe’s furniture assembly",
  [assembly + "sams-club-assembly/"]: "Sam’s Club furniture assembly",
  [assembly + "grill-assembly/"]: "Grill assembly",
  // The fence page asks "How much will the repair cost?"
  "/services/outdoor-repairs-installations/fence-repair/": "Fence repair",
  "/services/tv-entertainment-setup/cable-concealment-soundbar-installation/": "Soundbar installation",
  [plumbing + "sink-drains-minor-clogs/"]: "Clearing a minor sink clog",
  "/services/property-maintenance/office-shelving-signs-boards/": "Mounting office shelving, signs and boards",
  "/services/property-maintenance/recurring-property-maintenance/": "Regular property maintenance",
};

const brandNames = /^(?:Academy Sports|Crate and Barrel|DICK.S Sporting Goods|Office Depot|Pottery Barn|Sam.s Club|West Elm)\b/;

// "Bed Frame Assembly" reads "Bed frame assembly" inside a sentence. Brands and
// words with several capitals, such as TV or LVP, stay as they are.
function sentenceName(name: string) {
  const start = brandNames.exec(name)?.[0] ?? name.slice(0, 1).toUpperCase();
  return (start + name.slice(start.length).replace(/\p{L}+/gu, (word, at: number) =>
    /\p{Lu}.*\p{Lu}/u.test(at ? word : start + word) ? word : word.toLowerCase())).replaceAll("'", "’");
}

/** The sentence with the current price, or nothing while the CRM lacks an amount it needs. */
export function priceAnswer(page: Pick<SitePage, "path" | "kind">, name: string, prices?: ServicePrices) {
  const { path } = page;
  const price = servicePrice(page, prices);
  if (!price || keptAnswers.has(path)) return;
  const from = money(price.fromCents);
  const minimum = shownMinimum(price);
  if (path === disposal) {
    const repair = repairPrice(page, prices);
    return repair && "Replacing a garbage disposal is a flat " + from + " when no new pipes are needed, and a repair starts at " +
      money(repair.fromCents) + ".";
  }
  if (path === plumbing + "toilet-repair-replacement/") {
    const replacement = prices?.get("toilet-replacement");
    return replacement && "Toilet repair starts at " + from + ", and toilet replacement starts at " + money(replacement.fromCents) + ".";
  }
  // This answer goes on with the price per foot, and the TV answers with the minimum.
  if (path.endsWith("/christmas-light-installation/")) {
    return minimum ? "Christmas light installation has a " + money(minimum) + " minimum per visit." : undefined;
  }
  const job = pricedJobs[path] ?? sentenceName(name);
  const unit = price.unit ? " " + price.unit.replace("sq. ft.", "square foot") : "";
  if (price.flat) return job + " is a flat " + from + unit + ".";
  if (path.startsWith(tv)) return job + " is priced from " + from + unit + ".";
  return job + (job.endsWith("repairs") ? " start at " : " starts at ") + from + unit +
    (minimum ? ", with a " + money(minimum) + " minimum per visit" : "") + ".";
}

const inDenver = (sentence: string) => sentence.replace(/ (starts? at|is priced from|is a flat|has a) /, " in Denver $1 ");

/** Call after placePrices, which reads the amounts of the file as names for the current ones. */
export function answerPrice($: CheerioAPI, page: SitePage, prices?: ServicePrices) {
  if (!approvedAnswers.has(page.path)) return;
  for (const { question, paragraph } of questionFields($)) {
    const name = costQuestion.exec(question)?.[1];
    if (!name) continue;
    const sentence = priceAnswer(page, name, prices);
    if (sentence) paragraph.prepend((namesDenver.has(page.path) ? inDenver(sentence) : sentence) + " ");
    return;
  }
}
