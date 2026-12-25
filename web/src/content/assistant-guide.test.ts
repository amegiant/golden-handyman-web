import { expect, it } from "vitest";
import type { ServicePrice } from "@/lib/service-price";
import { assistantGuide } from "./assistant-guide";

const price = (dollars: number, averageDollars: number | null = null, more: Partial<ServicePrice> = {}): ServicePrice => ({
  fromCents: dollars * 100, toCents: null, unit: null, averageCents: averageDollars && averageDollars * 100,
  minimumCents: null, flat: false, ...more,
});
const prices = new Map([
  ["/services/assembly-home-safety/furniture-assembly/", price(60, 150)],
  ["/tv-mounting-in-the-denver-area/", price(120, 165)],
  ["/services/drywall-repair/", price(75, 320)],
  ["/services/handyman-repairs/interior-painting/", price(300, 675)],
  ["toilet-replacement", price(180, 220)],
  ["disposal-repair", price(145)],
  ["/services/plumbing-fixtures/garbage-disposal-installation/", price(165, null, { flat: true })],
  ["/services/plumbing-fixtures/toilet-unclogging/", price(180, null, { flat: true })],
  ["/services/outdoor-repairs-installations/fence-repair/", price(150, 350)],
  ["/services/handyman-repairs/picture-hanging/", price(10, null, { minimumCents: 14000 })],
]);

it("quotes the CRM amounts in the words the owner approved", () => {
  const text = assistantGuide(prices);
  for (const line of [
    "The minimum for a visit is $140, and several small tasks can be combined in one visit.",
    "- Furniture assembly: from $60 per item, average job $150",
    "- TV mounting: from $120, average job $165",
    "- Interior painting: from $300 per room, average job $675",
    "- Garbage disposal: repair from $145, replacement $165 flat when no new pipes are needed",
    "- Clogged toilet: $180 flat",
    "- Office and shop repairs: estimate first, then one flat price for the whole job",
    "guaranteed for 30 to 180 days on small jobs and 180 days to 1 year on large jobs",
    "- 10 years of experience, 8,000+ clients, insured.",
  ]) expect(text).toContain(line);
  expect(text.match(/\/(?:handyman-(?!repairs)[a-z-]+|service-areas\/[a-z-]+)\/\)/g)).toHaveLength(35);
});

it("leaves out a price the CRM does not give", () => {
  const text = assistantGuide(new Map([...prices].filter(([key]) => key !== "toilet-replacement")));
  expect(text).not.toContain("Toilet replacement");
  expect(text).toContain("- Fence repair: from $150, average job $350");
  expect(assistantGuide().split("## Prices")[1]!.split("## Website")[0]).not.toContain("$");
});
