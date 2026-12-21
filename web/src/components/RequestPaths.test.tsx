import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { BookingLink, BookingProvider } from "./RequestPaths";
import { SourceReviews } from "./ContentBlocks";
import { pricePreview } from "@/lib/booking";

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

it("renders an approved price and its matching Offer in HTML and hides both together", () => {
  const path = "/services/fixture/";
  const offer = { path, laborCents: 123, slots: [{ start: "sample", end: "sample", label: "Sample" }] };
  const render = (initial?: typeof offer) => renderToStaticMarkup(
    <BookingProvider path={path} initial={pricePreview(initial)} serviceId="https://example.invalid/#fixture">
      <BookingLink />
    </BookingProvider>,
  );
  expect(render()).toBe("");
  const ambiguous = { ...offer, unit: "hour" };
  expect(render(ambiguous)).toBe("");
  const html = render(offer);
  expect(html).toContain("from $1.23, labor");
  expect(html).toContain('"minPrice":1.23');
  expect(html).toContain('"priceCurrency":"USD"');
});
