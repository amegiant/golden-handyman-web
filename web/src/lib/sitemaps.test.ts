import { expect, it } from "vitest";
import { business } from "@/config/business";
import { getPage, paths } from "@/content/pages";
import robots from "@/app/robots";
import { parseSitemap } from "../../scripts/inventory/parse";
import { listed } from "./indexing";
import { maps, sitemap } from "./sitemaps";

it("lists every page once except the four post lists, and adds the partners canonical", async () => {
  const index = parseSitemap(await sitemap("sitemap_index.xml").text());
  expect(index.kind).toBe("index");
  expect(index.locations).toEqual(maps.map(file => business.origin + "/" + file));
  expect(robots().sitemap).toBe(business.origin + "/sitemap_index.xml");
  const all = [];
  const counts = { "page-sitemap.xml": 168, "post-sitemap.xml": 10 };
  for (const name of maps) {
    const response = sitemap(name);
    expect(response.headers.get("content-type")).toMatch(/^application\/xml/);
    const child = parseSitemap(await response.text());
    expect(child.kind).toBe("urls");
    expect(child.locations).toHaveLength(counts[name]);
    all.push(...child.locations);
  }
  const expected = [...paths, "/partners/"].filter(listed);
  expect(expected).toHaveLength(178);
  expect(all.sort()).toEqual(expected.map(path => business.origin + path).sort());
});

it("asks search engines to skip exactly the pages left out of the maps", () => {
  for (const path of paths) expect(/noindex/.test(getPage(path)!.robots), path).toBe(!listed(path));
});

it("dates only the pages with a reviewed change", async () => {
  const text = await sitemap("page-sitemap.xml").text();
  expect(text).toMatch(/<loc>https:\/\/golden-handyman\.com\/about\/<\/loc><lastmod>2026-/);
  expect(text).toMatch(/<loc>https:\/\/golden-handyman\.com\/privacy\/<\/loc><\/url>/);
});
