import { expect, it } from "vitest";
import { business } from "@/config/business";
import { paths } from "@/content/pages";
import robots from "@/app/robots";
import { parseSitemap } from "../../scripts/inventory/parse";
import { maps, sitemap } from "./sitemaps";

it("keeps the original XML maps and adds the partners canonical once", async () => {
  const index = parseSitemap(await sitemap("sitemap_index.xml").text());
  expect(index.kind).toBe("index");
  expect(index.locations).toEqual(maps.map(file => business.origin + "/" + file));
  expect(robots().sitemap).toBe(business.origin + "/sitemap_index.xml");
  const all = [];
  const counts = { "page-sitemap.xml": 168, "post-sitemap.xml": 10, "category-sitemap.xml": 4 };
  for (const name of maps) {
    const response = sitemap(name);
    expect(response.headers.get("content-type")).toMatch(/^application\/xml/);
    const child = parseSitemap(await response.text());
    expect(child.kind).toBe("urls");
    expect(child.locations).toHaveLength(counts[name]);
    all.push(...child.locations);
  }
  expect(all.sort()).toEqual([...paths, "/partners/"].map(path => business.origin + path).sort());
});
