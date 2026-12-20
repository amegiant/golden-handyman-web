import { expect, it } from "vitest";
import { load } from "cheerio";
import { hasTimeRate, mentionsTimeRate } from "@/lib/price-policy";
import { estimate } from "@/lib/light-estimate";
import { getPage, paths } from "@/content/pages";
import { visibleQuestions } from "@/content/questions";
import { prepareDocument } from "@/content/document";
import { edits } from "@/content/revisions";
import { approvedPrices } from "@/server/availability";
import { publicSummary } from "@/server/reviews";
import { guideValid, inspectPage } from "../scripts/parity/launch";
import { GET as guide } from "@/app/llms.txt/route";
import { parsePage } from "../scripts/inventory/parse";
import { comparePage } from "../scripts/parity/compare";
import { makeReport, renderReport } from "../scripts/parity/report";
import { site } from "../scripts/inventory/request";
import { aboutAfter, aboutBefore, lightingPath, newAnswer, newHeading, oldAnswer, oldHeading } from "../scripts/pricing-change";

it.each(["hourly rate", "HOURLY", "By the hour", "per\u00a0hour", "per hr", "$75/hr", "$/hr", "/hr", "hour rate",
  "$ 85 / h", "＄90／hr", "$150 an hour", "rate per handyman hour", "hour-based billing",
  "Charged for each hour", "$60 per-hour", "$70 per worker per hour", "почасовая оплата"])(
  "rejects %s in public copy", text => {
    expect(mentionsTimeRate(text)).toBe(true);
    expect(hasTimeRate({ block: [text] })).toBe(true);
  },
);

it("preserves business hours, visit duration and linear footage", () => {
  for (const s of ["Open 8:30 AM–9:00 PM", "2.5 hours", "One-hour visit", "Allow an hour for installation",
    "One story — $3.50/ft", "$4.50 per linear foot", "work-hour restrictions", "from $149, labor"]) {
    expect(mentionsTimeRate(s)).toBe(false);
  }
  expect(hasTimeRate({ duration: "PT1H", openingHours: "Mo-Sa 08:30-21:00" })).toBe(false);
});

it("checks decoded HTML and structured units, even if a rate is hidden from view", async () => {
  for (const fragment of ["<b>Hourly</b> rate", "<i>per</i>&nbsp;hour", "$70<span>/hr</span>",
    '<p hidden>by the hour</p>', '<img alt="from $70/hr">', '<meta name="description" content="$70/hr">',
    '<input placeholder="Hourly estimate">', '<script type="application/ld+json">{"unitCode":"HUR"}</script>',
    '<script type="application/ld+json">{"priceSpecification":{"unitText":"hour"}}</script>',
    '<script type="application/ld+json">{"name":"per\\u0020hour"}</script>']) {
    expect(inspectPage("/", '<main id="main">' + fragment + "</main>").issues, fragment).toContain("time-based pricing");
  }
  const llms = await guide().text();
  const publicPaths = [...paths, "/partners/"];
  expect(guideValid(llms, publicPaths)).toBe(true);
  expect(guideValid(llms + "\n$75/hr", publicPaths)).toBe(false);
});

it("filters prohibited prices and reviews without replacing a rate with a misleading flat amount", () => {
  const price = { visible: true, path: "/service/", laborCents: 12000 };
  expect(approvedPrices({ items: [price] })).toHaveLength(1);
  for (const item of [{ kind: "HOURLY" }, { unit: "hour" }, { unitCode: "HUR" }, { rateType: "per_hour" },
    { hourlyRate: 70 }, { description: "$70/hr" }, { priceSpecification: { unitText: "hours" } }]) {
    expect(approvedPrices({ items: [{ ...price, ...item }] })).toEqual([]);
  }
  const review = { source: "GOOGLE", approved: true, privacyReviewed: true, services: [], text: "Very good work" };
  const summary = publicSummary({ rating: 5, count: 2, items: [review, { ...review, text: "Good hourly rate" }] });
  expect(summary?.items.map(item => item.text)).toEqual(["Very good work"]);
});

it("prevents a future title or FAQ revision from reintroducing a rate", () => {
  const previous = { path: "/", title: "Title", description: "Summary", h1: "Heading", faq: [] };
  for (const change of [{ title: "Hourly rates" }, { description: "Rates per hour" }, { h1: "$70/hr" },
    { faq: [{ question: "How much?", answer: "$70/hr" }] }]) {
    expect(() => edits(previous, { ...previous, ...change })).toThrow();
  }
});

it("keeps the two allowed changes separate from failures and does not waive another field", () => {
  const lighting = (question: string, answer: string, label: string, after: string) =>
    '<main><h2>FAQ</h2><p>' + label + '</p><h3>' + question + '</h3><p>' + answer + '</p><p>Length estimate</p></main>' +
    '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: [{ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } }],
      description: after }) + "</script>";
  const first = lighting(oldHeading, oldAnswer, "$70 per hour per handyman.", "Keep");
  const last = lighting(newHeading, newAnswer,
    "Enter the house height and length. Enter the length, for example 100 or 125.5 feet. Estimate only. We can provide an exact estimate on-site.", "Keep");
  const compare = (path: string, before: string, after: string) => {
    const url = site + path;
    return comparePage({ url, finalUrl: url, finalStatus: 200, status: 200, content: parsePage(before, url) },
      200, parsePage(after, url), {});
  };
  const ok = compare(lightingPath, first, last);
  const about = compare("/about/", "<main>" + aboutBefore + "</main>", "<main>" + aboutAfter + " Find out more.</main>");
  expect(ok.failures).toEqual([]);
  expect(about.failures).toEqual([]);
  const report = makeReport([ok, about], "inventory");
  expect(report.summary.priceChanges).toBe(2);
  expect(load(renderReport(report))("[data-price-changes] li")).toHaveLength(2);
  expect(compare(lightingPath, first, first).failures).toContain("time-based pricing");
  expect(compare(lightingPath, first, lighting(newHeading, newAnswer, "Shorter.", "Keep")).failures).toContain("words");
  expect(compare(lightingPath, first, last.replace("Keep", "Other")).failures).toContain("JSON-LD");
  expect(compare(lightingPath, first, last.replace("FAQ</h2>", "Revised</h2>")).failures).toContain("H2/H3");
  expect(compare(lightingPath, first, last.replaceAll("$3.50", "$8.00")).failures).toContain("JSON-LD");
  expect(compare("/other/", first, last).failures).toContain("JSON-LD");
  expect(compare("/other/", last, last + "<footer>$80/hr</footer><script type=\"application/ld+json\">{\"unitCode\":\"HUR\"}</script>")
    .failures).toContain("time-based pricing");
});

it("retains the original rates and the visible answer on the only affected service", () => {
  const page = getPage(lightingPath)!;
  expect(hasTimeRate([page.title, page.description, page.body, page.schema, page.faq])).toBe(false);
  expect(visibleQuestions(prepareDocument(page))).toContainEqual({ question: newHeading, answer: newAnswer });
  expect(getPage("/about/")!.body).toContain(aboutAfter);
  expect(estimate("1", "100").total).toBe("$350.00");
  expect(estimate("2", "125.5").total).toBe("$564.75");
  expect(estimate("2", ".01").total).toBe("$0.05");
  for (const input of ["", "0", "-1", "1e2", "0.0001", "1".repeat(65), "10000000000000000"]) {
    expect(estimate("2", input).error).toBeTruthy();
  }
  expect(estimate("3", "100").error).toBeTruthy();
});
