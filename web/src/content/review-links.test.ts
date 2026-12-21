import { load } from "cheerio";
import { expect, it } from "vitest";
import { business } from "../config/business";
import { getPage, paths } from "./pages";
import { prepareUsability } from "./usability";

it("keeps the public business profile on imported Google review links", () => {
  let links = 0;
  for (const path of paths) {
    const page = getPage(path)!;
    if (!page.body.includes("https://www.google.com/maps")) continue;
    const $ = load(page.body, null, false);
    prepareUsability($, page);
    for (const link of $('a[href^="https://www.google.com/maps"]')) {
      expect($(link).attr("href"), path).toBe(business.googleMaps);
      links++;
    }
  }
  expect(links).toBeGreaterThan(0);
  expect(business.googleMaps).toBe("https://www.google.com/maps?cid=8763453059152999722");
});

it("leaves other Maps links alone", () => {
  const $ = load('<a href="https://www.google.com/maps">Directions</a>', null, false);
  prepareUsability($, getPage("/contact/")!);
  expect($("a").attr("href")).toBe("https://www.google.com/maps");
});
