import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { SiteTemplate } from "@/components/SiteTemplate";
import menu from "@/config/service-menu.json";
import { prepareDocument } from "@/content/document";
import { getPage, paths } from "@/content/pages";
import { visibleQuestions } from "@/content/questions";
import { answerPrice, approvedAnswers, pricePath, quotesFor, servicePrice } from "@/content/service-prices";
import { isService } from "@/content/types";
import { publicPrices } from "./service-prices";

vi.mock("next/navigation", async original => ({ ...await original<object>(), useRouter: () => ({ push: vi.fn() }) }));

const anchoring = "/services/assembly-home-safety/furniture-anti-tip-anchoring/";
const row = (key: string, more = {}) => ({ key, fromCents: 2000, toCents: null, unit: "per item", averageCents: null, minimumCents: 14000, flat: false, ...more });
const pages = paths.map(path => getPage(path)!).filter(page => isService(page.kind));
const services = pages.filter(page => page.kind !== "city-service");

const approved = [...approvedAnswers];
afterEach(() => {
  approvedAnswers.clear();
  for (const path of approved) approvedAnswers.add(path);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function render(path: string, items: unknown[] | null) {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("SITE_ENV", "staging");
  vi.stubEnv("CRM_PUBLIC_READS", "fixture");
  vi.stubEnv("CRM_BASE_URL", "http://127.0.0.1:43210");
  vi.stubEnv("CRM_SITE_TOKEN", "");
  vi.stubGlobal("fetch", vi.fn(async (request: URL | string) => {
    if (!String(request).endsWith("/service-prices") || !items) return new Response("", { status: 503 });
    return Response.json({ items });
  }));
  return load(renderToStaticMarkup(await SiteTemplate({ page: getPage(path)! })));
}
const words = (text: string) => text.replace(/\s+/g, " ").trim();

it("shows the starting price as plain text and leaves the page as it was without one", async () => {
  approvedAnswers.add(anchoring);
  const html = await render(anchoring, [row(anchoring)]);
  expect(words(html(".service-price").text())).toBe("Tim Golden Hands in Denver: Furniture Anti-Tip Anchoring From $20 per item Minimum $140 per visit Every visit has a $140 minimum, even for one small job. You can combine several jobs in one visit.");
  html(".service-price").remove();
  const plain = await render(anchoring, null);
  expect(plain(".service-price")).toHaveLength(0);
  // A sentence in front of a long answer also gets the line break of long copy.
  const sentence = "At Tim Golden Hands, furniture anti-tip anchoring starts at $20 per item, with a $140 minimum per visit. ";
  expect(html("body").html()).toContain(sentence);
  html("br").remove();
  plain("br").remove();
  expect(html("body").html()!.replaceAll(sentence, "")).toBe(plain("body").html());
});

it("adds an average only when the CRM has one and hides a minimum that says nothing new", async () => {
  const html = await render(anchoring, [row(anchoring, { fromCents: 18000, unit: null, averageCents: 26050 })]);
  expect(words(html(".service-price").text())).toBe("Tim Golden Hands in Denver: Furniture Anti-Tip Anchoring From $180 Average $260.50 per job");
});

it("explains a replacement, a new installation and an estimate in words", async () => {
  const disposal = "/services/plumbing-fixtures/garbage-disposal-installation/";
  const one = (key: string, fromCents: number) => row(key, { fromCents, unit: null, minimumCents: null });
  const full = await render(disposal, [one(disposal, 16500), one("disposal-repair", 14500), { ...one("disposal-new-installation", 25000), toCents: 40000 }]);
  expect(words(full(".service-price").text())).toContain("Repair from $145 Replacement $165 flat price Replacing a disposal is a flat $165 when no new pipes are needed. A brand-new installation with all the piping is usually $250 to $400");
  expect((await render(disposal, [one(disposal, 16500)]))(".service-price p")).toHaveLength(1);
  const raised = await render(disposal, [one(disposal, 17000), one("disposal-repair", 15000)]);
  expect(words(raised(".service-job").text())).toContain("Replacing a disposal is a flat $170");
  for (const text of [raised(".service-faq").text(), raised('script[type="application/ld+json"]').text()]) {
    expect(text).toContain("Repairs start at $150, and a replacement is a flat $170");
  }
  const clog = "/services/plumbing-fixtures/toilet-unclogging/";
  expect(words((await render(clog, [{ ...one(clog, 18000), flat: true }]))(".service-price").text())).toBe("Tim Golden Hands in Denver: Toilet Unclogging Flat price $180");
  const office = await render("/services/property-maintenance/office-shop-repairs/", null);
  expect(office(".service-price").text()).toContain("one clear flat price");
  expect(office(".service-price").text()).not.toContain("$");
});

it("replaces the amounts in the text and in the FAQ data together", async () => {
  const path = "/tv-mounting-in-the-denver-area/tcl-tv-mounting/";
  const tv = "/tv-mounting-in-the-denver-area/";
  const html = await render(path, [row(tv, { fromCents: 12000, unit: "per TV", minimumCents: 15500 })]);
  expect(html(".service-price b").first().text()).toBe("$120");
  const faq = html(".service-faq").text();
  expect(faq).toContain("$155");
  expect(html.html()).not.toContain("$140");
  expect(html('script[type="application/ld+json"]').text()).toContain("$155");
  const lights = "/services/outdoor-repairs-installations/christmas-light-installation/";
  const text = (await render(lights, [
    row(lights, { fromCents: 375, unit: "per linear foot" }),
    row("christmas-lights-two-story", { fromCents: 500, unit: "per linear foot", minimumCents: null }),
  ])).html();
  expect(text).toContain("$3.75 per linear foot");
  expect(text).toContain("$5 on a two-story house");
  expect(text).not.toMatch(/\$3\.50|\$4\.50/);
});

it("opens the answer about the cost with the current price and keeps the rest of the page", async () => {
  const toilet = "/services/plumbing-fixtures/toilet-repair-replacement/";
  const disposal = "/services/plumbing-fixtures/garbage-disposal-installation/";
  const one = (key: string, dollars: number, more = {}) => row(key, { fromCents: dollars * 100, unit: null, ...more });
  const home = "/services/assembly-home-safety/";
  const cases: [string, unknown[], string][] = [
    [home + "desk-assembly/", [one(home + "desk-assembly/", 100)], "At Tim Golden Hands, desk assembly starts at $100, with a $140 minimum per visit. "],
    [home + "wardrobe-assembly/", [one(home + "wardrobe-assembly/", 150, { averageCents: 25000 })], "At Tim Golden Hands, wardrobe assembly starts at $150. "],
    [home + "ikea-pax-assembly/", [one(home + "ikea-pax-assembly/", 170, { unit: "per wardrobe" })], "At Tim Golden Hands, IKEA PAX assembly starts at $170 per wardrobe. "],
    [home + "bobs-furniture-assembly/", [one(home + "furniture-assembly/", 60, { unit: "per item" })],
      "At Tim Golden Hands, Bob’s furniture assembly starts at $60 per item, with a $140 minimum per visit. "],
    [home + "pottery-barn-furniture-assembly/", [one(home + "furniture-assembly/", 150)], "At Tim Golden Hands, Pottery Barn furniture assembly starts at $150. "],
    ["/services/handyman-repairs/mailbox-installation/", [one("/services/handyman-repairs/mailbox-installation/", 150)],
      "At Tim Golden Hands, mailbox installation starts at $150. "],
    ["/services/outdoor-repairs-installations/fence-repair/", [one("/services/outdoor-repairs-installations/fence-repair/", 150)],
      "At Tim Golden Hands, fence repair starts at $150. "],
    ["/services/handyman-repairs/laminate-lvp-installation/",
      [one("/services/handyman-repairs/laminate-lvp-installation/", 3, { unit: "per sq. ft." })],
      "At Tim Golden Hands, laminate and LVP flooring installation starts at $3 per square foot, with a $140 minimum per visit. "],
    ["/services/plumbing-fixtures/sink-drains-minor-clogs/",
      [one("/services/plumbing-fixtures/sink-drains-minor-clogs/", 150, { flat: true, minimumCents: null })],
      "At Tim Golden Hands, clearing a minor sink clog is a flat $150. "],
    ["/tv-mounting-in-the-denver-area/", [one("/tv-mounting-in-the-denver-area/", 120, { unit: "per TV" })],
      "At Tim Golden Hands, TV installation is priced from $120. "],
    ["/tv-mounting-in-the-denver-area/sony-bravia-tv-mounting/", [one("/tv-mounting-in-the-denver-area/", 120, { unit: "per TV" })],
      "At Tim Golden Hands, Sony BRAVIA TV installation is priced from $120. "],
    ["/services/outdoor-repairs-installations/christmas-light-installation/",
      [one("/services/outdoor-repairs-installations/christmas-light-installation/", 3.5, { unit: "per linear foot" })],
      "At Tim Golden Hands, Christmas light installation has a $140 minimum per visit. "],
    [toilet, [one(toilet, 100, { minimumCents: null }), one("toilet-replacement", 180)],
      "At Tim Golden Hands, toilet repair starts at $100, and toilet replacement starts at $180. "],
    [disposal, [one(disposal, 165), one("disposal-repair", 145)],
      "At Tim Golden Hands, replacing a garbage disposal is a flat $165 when no new pipes are needed, and a repair starts at $145. "],
    // Without an amount that the sentence needs, the answer stays as it was.
    [toilet, [one(toilet, 100)], ""],
    [disposal, [one(disposal, 165)], ""],
  ];
  const answers = (html: Awaited<ReturnType<typeof render>>) => {
    const graph = JSON.parse(html('script[type="application/ld+json"]').first().text());
    const faq = graph["@graph"].find((node: { "@type": string }) => node["@type"] === "FAQPage").mainEntity;
    return {
      visible: html(".service-faq details p").toArray().map(node => words(html(node).text())),
      data: faq.map((item: { acceptedAnswer: { text: string } }) => words(item.acceptedAnswer.text)),
    };
  };
  for (const [path, items, sentence] of cases) {
    approvedAnswers.add(path);
    const plain = answers(await render(path, null));
    const priced = answers(await render(path, items));
    const index = plain.data.findIndex((_: string, i: number) => priced.data[i] !== plain.data[i]);
    expect(priced.data, path).toEqual(plain.data.map((text: string, i: number) => sentence && i === index ? sentence + text : text));
    expect(index >= 0, path).toBe(!!sentence);
    expect(priced.visible, path).toEqual(priced.data);
  }
}, 30_000);

it("adds one sentence to one answer on every other page and none to the pages which keep theirs", () => {
  const own = services.filter(page => pricePath(page, new Map()) === page.path).map(page => page.path);
  const prices = publicPrices({ items: [...own, "toilet-replacement", "disposal-repair"].map(key => row(key)) })!;
  for (const page of services) approvedAnswers.add(page.path);
  const same: string[] = [];
  for (const page of services) {
    const before = visibleQuestions(prepareDocument(page));
    const $ = prepareDocument(page);
    answerPrice($, page, prices);
    const changed = visibleQuestions($).filter(({ answer }, i) => answer !== before[i]!.answer);
    if (!changed.length) same.push(page.path);
    else {
      expect(changed, page.path).toHaveLength(1);
      expect(changed[0]!.answer, page.path).toMatch(/^At Tim Golden Hands, [^.$]*\$(?:20|140)\b[^.]*\. \S/);
    }
  }
  expect(same.toSorted()).toEqual([
    "/services/assembly-home-safety/overhead-garage-storage-rack-installation/",
    "/services/plumbing-fixtures/toilet-unclogging/",
  ]);
  for (const page of pages.filter(page => page.kind === "city-service")) {
    const $ = prepareDocument(page);
    answerPrice($, page, prices);
    expect(visibleQuestions($), page.path).toEqual(visibleQuestions(prepareDocument(page)));
  }
});

it("names the price only on the pages which the owner approved", () => {
  const prices = publicPrices({ items: [...services.map(page => pricePath(page, new Map())), "toilet-replacement", "disposal-repair"]
    .filter((key, i, keys) => keys.indexOf(key) === i).map(key => row(key)) })!;
  const changed = pages.filter(page => {
    const $ = prepareDocument(page);
    answerPrice($, page, prices);
    return JSON.stringify(visibleQuestions($)) !== JSON.stringify(visibleQuestions(prepareDocument(page)));
  }).map(page => page.path);
  expect(changed.toSorted()).toEqual(approved.toSorted());
  expect(approved).not.toContain("/services/assembly-home-safety/overhead-garage-storage-rack-installation/");
});

it("knows the source of every amount on every service page", () => {
  for (const page of pages) {
    const text = prepareDocument(page).root().text() + page.title + page.description;
    const found = new Set(text.match(/\$\s?\d+(?:,\d{3})*(?:\.\d+)?/g));
    const known = quotesFor(page.path).map(quote => quote.amount);
    for (const amount of found) expect(known, page.path).toContain(amount);
  }
});

it("gives brand and city pages the price of the service they describe", () => {
  const own = new Set(services.filter(page => pricePath(page, new Map()) === page.path).map(page => page.path));
  expect(own.size).toBe(76);
  const prices = publicPrices({ items: [...own].map(key => row(key)) })!;
  expect(prices.size).toBe(76);
  for (const page of pages) expect(servicePrice(page, prices), page.path).toBeDefined();
  for (const { href } of menu.flatMap(group => group.links.slice(1))) {
    if (href !== "/handyman-denver/") expect(services.some(page => page.path === href), href).toBe(true);
  }
});

it("drops doubtful rows, other wording and repeated pages", () => {
  expect(publicPrices(null)).toBeUndefined();
  for (const bad of [{ fromCents: 0 }, { fromCents: 19.5 }, { unit: "per hour" }, { averageCents: 1 }, { minimumCents: "150" }, { toCents: 1 }, { note: "x" }, { flat: null }, { flat: true, averageCents: 9000 }]) {
    expect(publicPrices({ items: [row(anchoring, bad)] })?.size, JSON.stringify(bad)).toBe(0);
  }
  expect(publicPrices({ items: [row(anchoring), row(anchoring)] })?.size).toBe(0);
});
