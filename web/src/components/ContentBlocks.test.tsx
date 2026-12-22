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

it("shows the three checked ratings as plain text and prefers a live Google value", () => {
  expect(renderToStaticMarkup(<Reviews page={city} />)).toBe("");
  const { google, yelp, thumbtack } = business.ratings;
  for (const compact of [true, false]) {
    const html = renderToStaticMarkup(<Trust compact={compact} />);
    for (const [score, site] of [[google, "Google"], [yelp, "Yelp"], [thumbtack, "Thumbtack"]]) {
      expect(html).toContain(`<b>${score}</b> ${site}`);
    }
    expect(html).not.toMatch(/<a\b|data-crm/);
  }
  expect(renderToStaticMarkup(<Trust compact />)).toContain("10 years");
  expect(renderToStaticMarkup(<Trust compact years={false} />)).not.toContain("10 years");
  expect(renderToStaticMarkup(<Trust reviews={reviews} />)).toContain("<b>4.0</b> Google");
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
  expect(html).not.toContain("trustindex");
  const [first, more] = html.split("<details>");
  expect(first!.match(/<blockquote>/g)).toHaveLength(3);
  expect(more).toContain("Show 6 more reviews");
  expect(renderToStaticMarkup(<Reviews reviews={reviews} page={city} />)).not.toContain("out of 5 stars");
  expect(renderToStaticMarkup(<ReviewRating rating={3} />)).toContain("3 out of 5 stars");
  for (const rating of [undefined, 0, -1, 3.5, 6, NaN]) {
    expect(renderToStaticMarkup(<ReviewRating rating={rating} />)).toBe("");
  }
});
