import paths from "../../content/paths.json";
import { modifiedTimes } from "@/content/publications";
import { utcStamp } from "@/content/revisions";
import { business } from "@/config/business";
import { listed } from "./indexing";

export const maps = ["page-sitemap.xml", "post-sitemap.xml"] as const;
export type MapName = (typeof maps)[number];

export function mapFor(path: string): MapName {
  if (path === "/blog/" || /^\/\d{4}\/\d\d\/\d\d\//.test(path)) return "post-sitemap.xml";
  return "page-sitemap.xml";
}

export function sitemap(name: MapName | "sitemap_index.xml", dates: ReadonlyMap<string, string> = modifiedTimes) {
  const isIndex = name === "sitemap_index.xml";
  const root = isIndex ? "sitemapindex" : "urlset";
  const tag = isIndex ? "sitemap" : "url";
  const locations = isIndex ? maps.map(file => "/" + file) : [...paths, "/partners/"].filter(path => listed(path) && mapFor(path) === name);
  const entries = locations.map(path => {
    if (!/^\/[a-z0-9./-]*$/.test(path) || path.includes("..") || path.includes("//")) {
      throw new Error("Invalid sitemap path");
    }
    const date = isIndex ? [...dates].filter(([key]) => listed(key) && "/" + mapFor(key) === path)
      .map(([, value]) => value).sort().at(-1) : dates.get(path);
    if (date !== undefined && !utcStamp(date)) throw new Error("Invalid sitemap lastmod");
    const lastmod = date ? "<lastmod>" + date + "</lastmod>" : "";
    return "  <" + tag + "><loc>" + business.origin + path + "</loc>" + lastmod + "</" + tag + ">";
  });
  return new Response([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<' + root + ' xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries, "</" + root + ">", "",
  ].join("\n"), { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
