import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { getPage } from "@/content/pages";
import { Reviews, Trust } from "./ContentBlocks";

const city = getPage("/handyman-denver/")!;
const service = getPage("/services/plumbing-fixtures/garbage-disposal-installation/")!;
const reviews = {
  rating: 4, count: 2, items: [
    { text: "fixture-A", city: "Denver", services: [] },
    { text: "fixture-B", services: [service.path] },
  ],
};

it("does not invent a rating or reviews when the source is offline", () => {
  expect(renderToStaticMarkup(<Reviews page={city} />)).toBe("");
  expect(renderToStaticMarkup(<Trust />)).not.toContain("Google");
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
