import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { BookingLink } from "./RequestPaths";
import { SourceReviews } from "./ContentBlocks";

it("shows a booking choice only with an approved price and available time", () => {
  expect(renderToStaticMarkup(<BookingLink />)).toBe("");
  expect(renderToStaticMarkup(<BookingLink choice={{ available: false, laborCents: 100 }} />)).toBe("");
  expect(renderToStaticMarkup(<BookingLink choice={{ available: true, laborCents: 0 }} />)).toBe("");
  const link = renderToStaticMarkup(<BookingLink choice={{ available: true, laborCents: 123 }} />);
  expect(link).toContain("Pick a time");
  expect(link).toContain("from $1.23, labor");
});

it("keeps the original anonymous quotes and adds a count only for a verified summary", () => {
  expect(renderToStaticMarkup(<SourceReviews />)).not.toContain("review-count");
  const html = renderToStaticMarkup(<SourceReviews reviews={{ rating: 4, count: 2, items: [] }} />);
  expect(html).toContain("4.0 on Google · 2 reviews");
  expect(html.match(/<blockquote>/g)).toHaveLength(9);
});
