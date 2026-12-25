import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { business } from "@/config/business";
import { getPage } from "@/content/pages";
import { ReviewRating, Reviews, SourceReviews, Trust } from "./ContentBlocks";

const city = getPage("/handyman-denver/")!;
const service = getPage("/services/plumbing-fixtures/garbage-disposal-installation/")!;
const reviews = {
  rating: 4, count: 2, items: [
    { text: "fixture-A", city: "Denver", services: [] },
    { text: "fixture-B", services: [service.path] },
  ],
};

it("shows the review count and four ratings as plain text and prefers a live Google value", () => {
  expect(renderToStaticMarkup(<Reviews page={city} />)).toBe("");
  const { google, taskrabbit, thumbtack, yelp } = business.ratings;
  for (const compact of [true, false]) {
    const html = renderToStaticMarkup(<Trust compact={compact} />);
    for (const [score, site] of [[google, "Google"], [taskrabbit, "TaskRabbit"], [thumbtack, "Thumbtack"], [yelp, "Yelp"]]) {
      expect(html).toContain(`<b>${score}</b>\u00a0${site}`);
    }
    expect(html).toContain("600+ reviews:");
    expect(html).not.toMatch(/<a\b|data-crm/);
  }
  expect(renderToStaticMarkup(<Trust reviews={reviews} />)).toContain("<b>4.0</b>\u00a0Google");
  const facts = (block: React.ReactElement) =>
    [...renderToStaticMarkup(block).matchAll(/<span class="trust-fact">([^<]+)<\/span>/g)].map(match => match[1]);
  expect(facts(<Trust />))
    .toEqual(["10 years of experience", "Workmanship guarantee of up to 1 year", "Fair, clear prices", "Insured"]);
  expect(facts(<Trust compact guarantee={business.warranty.maximum} />))
    .toEqual(["10 years of experience", "Guarantee up to 180 days", "Fair, clear prices", "Insured"]);
});

it("puts the award after the reviews and facts, and only where it is asked for", () => {
  const html = renderToStaticMarkup(<Trust award />);
  expect(html.indexOf("600+ reviews:")).toBeLessThan(html.indexOf("Insured"));
  expect(html.indexOf("Insured")).toBeLessThan(html.indexOf('class="award"'));
  expect(html).toContain(`href="${business.award.href}" target="_blank" rel="nofollow noopener"`);
  expect(html).toContain('alt="Quality Business Awards 2026 winner badge for Tim Golden Hands" width="372" height="313"');
  expect(html).toContain("Winner, Handyman, Centennial, CO");
  // Only the address of the winner page says "best". The visible words don't.
  expect(html.replace(business.award.href, "")).not.toMatch(/best|95%|Denver|rel="preload"/i);
  expect(renderToStaticMarkup(<Trust compact />)).not.toContain("award");
});

it("only shows local items as local, falls back to general Google reviews, and ranks matching work first", () => {
  const local = renderToStaticMarkup(<Reviews page={city} reviews={reviews} />);
  expect(local).toContain("Reviews from Denver");
  expect(local).toContain("fixture-A");
  expect(local).not.toContain("fixture-B");
  const general = renderToStaticMarkup(<Reviews page={{ ...city, city: "Centennial" }} reviews={reviews} />);
  expect(general).toContain("Google reviews");
  expect(general).not.toContain("Reviews from");
  const ranked = renderToStaticMarkup(<Reviews page={service} reviews={reviews} />);
  expect(ranked.indexOf("fixture-B")).toBeLessThan(ranked.indexOf("fixture-A"));
});

it("uses only each approved quote's rating, independent of the business average", () => {
  const html = renderToStaticMarkup(<SourceReviews reviews={reviews} />);
  expect(html).toContain("4.0 on Google");
  expect(html.match(/aria-label="5 out of 5 stars"/g)).toHaveLength(9);
  expect(html.match(/<span>5\/5<\/span>/g)).toHaveLength(9);
  expect(html).not.toContain("trustindex.io");
  expect(html).toContain("<b>Eric C.</b> on Google, <time dateTime=\"2026-07\">July 2026</time>");
  expect(html.match(/<time /g)).toHaveLength(9);
  expect(renderToStaticMarkup(<Reviews reviews={reviews} page={city} />)).not.toContain("out of 5 stars");
  expect(renderToStaticMarkup(<ReviewRating rating={3} />)).toContain("3 out of 5 stars");
  for (const rating of [undefined, 0, -1, 3.5, 6, NaN]) {
    expect(renderToStaticMarkup(<ReviewRating rating={rating} />)).toBe("");
  }
});
