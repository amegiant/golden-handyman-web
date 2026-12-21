import { load } from "cheerio";
import { expand } from "jsonld";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { BookingLink, BookingPanel, BookingProvider } from "@/components/RequestPaths";
import { RelatedLinks } from "@/components/RelatedLinks";
import { features } from "@/config/features";
import { auxiliaryGraph, pageGraph } from "@/content/schema";
import { getPage } from "@/content/pages";
import { pricePreview } from "@/lib/booking";
import { visibleQuestions } from "@/content/questions";
import { faqMatches, offerMatches } from "../scripts/parity/structured";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const path = "/example/";
const serviceId = "https://example.invalid/example/#service";
const sample = { path, laborCents: 12345, slots: [{
  start: "2030-01-01T16:00:00Z", end: "2030-01-01T18:00:00Z", label: "Test time",
}] };

function renderOffer(initial = sample) {
  const $ = load(renderToStaticMarkup(
    <BookingProvider path={path} initial={pricePreview(initial)} serviceId={serviceId}>
      <BookingLink /><BookingPanel />
    </BookingProvider>
  ));
  const graph = [
    { "@type": "Service", "@id": serviceId },
    ...$("script[data-booking-schema]").toArray().map(el => JSON.parse($(el).text())),
  ];
  return { $, graph };
}

it("uses one CRM amount for the visible link, picker and linked Offer in server HTML", () => {
  const { $, graph } = renderOffer();
  expect($("[data-crm=price]").text()).toContain("from $123.45, labor");
  expect($("#pick-a-time strong").text()).toBe("from $123.45, labor");
  expect($("#pick-a-time select[name=start] option:not([disabled])")).toHaveLength(0);
  expect($.html()).not.toContain(sample.slots[0]!.start);
  expect($.html()).not.toContain(sample.slots[0]!.label);
  expect(pricePreview(sample)).toEqual({ path, laborCents: sample.laborCents });
  expect(graph[1]).toMatchObject({
    itemOffered: { "@id": serviceId },
    priceSpecification: { minPrice: 123.45, priceCurrency: "USD" },
  });
  expect(offerMatches($, graph)).toBe(true);
  expect(offerMatches($, graph.slice(0, 1))).toBe(false);
  expect(offerMatches($, [...graph, graph[1]])).toBe(false);
  expect(offerMatches($, [graph[0], { ...graph[1], price: 123.46 }])).toBe(false);
  expect(offerMatches($, [graph[0], { ...graph[1], itemOffered: {} }])).toBe(false);
  $("#pick-a-time strong").text("from $123.46, labor");
  expect(offerMatches($, graph)).toBe(false);
  $("#pick-a-time, [data-crm=price]").remove();
  expect(offerMatches($, graph)).toBe(false);
});

it.each([{ slots: [] }, { path: "/different/" }, { laborCents: 0 }, { laborCents: 2.5 }])(
  "omits both price and Offer when the input is ineligible (%j)", override => {
    const { $, graph } = renderOffer({ ...sample, ...override });
    expect(graph).toHaveLength(1);
    expect($("[data-crm=price], #pick-a-time, script").length).toBe(0);
    expect(offerMatches($, graph)).toBe(true);
  }
);

it("splits visible FAQ entries and rejects hidden, combined, missing and inaccurate answers", () => {
  const $ = load(`<main><h3>Unrelated?</h3><p>Intro</p><h2>Questions</h2>
    <h3>First?</h3><p>One <em>answer</em>.<span hidden>Private.</span></p>
    <details><summary>Second?</summary><p>Two.</p></details>
    <details hidden><summary>Private?</summary><p>No.</p></details>
    <h2>End</h2><h3>Other?</h3><p>More.</p></main>`);
  const questions = visibleQuestions($);
  expect(questions).toEqual([
    { question: "First?", answer: "One answer." }, { question: "Second?", answer: "Two." },
  ]);
  const doc = (items = questions) => [pageGraph(getPage("/")!, items)];
  expect(faqMatches($, doc())).toBe(true);
  expect(faqMatches($, doc([]))).toBe(false);
  expect(faqMatches($, doc([{ question: "First? One answer. Second?", answer: "Two." }]))).toBe(false);
  expect(faqMatches($, doc([questions[0]!, { question: "Second?", answer: "Three." }]))).toBe(false);
  $("main").empty();
  expect(faqMatches($, doc())).toBe(false);
  expect(faqMatches($, doc([]))).toBe(true);
});

it.each(["/partners/", "/search/", "/thank-you/"])("expands %s with a linked trail offline", async route => {
  const graph = auxiliaryGraph(route, "Example");
  const expanded = await expand(JSON.parse(JSON.stringify(graph)), {
    documentLoader: async url => {
      if (url !== "https://schema.org") throw new Error("Unexpected external context");
      return { documentUrl: url, document: { "@context": { "@vocab": url + "/" } } };
    },
  });
  expect(expanded).toHaveLength(3);
  expect(graph["@graph"][2]).toMatchObject({ "@type": "BreadcrumbList" });
});

it("adds no automatic link markup even when a candidate is supplied", () => {
  expect(features.automaticRelatedLinks).toBe(false);
  expect(renderToStaticMarkup(<RelatedLinks links={[{ href: "/example/", label: "Example" }]} />)).toBe("");
});
