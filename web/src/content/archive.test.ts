import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { load } from "cheerio";
import sharp from "sharp";
import { expect, it } from "vitest";
import { getPage, paths } from "./pages";
import { renderMarkdown } from "./public-html";
import type { AssetIndex } from "../../scripts/content/prepare";

it("has one document per public URL including all city and service templates", () => {
  const docs = readdirSync("content/pages", { recursive: true }).filter(f => String(f).endsWith("index.md"));
  expect(paths).toHaveLength(181);
  expect(docs).toHaveLength(paths.length);
  const pages = paths.map(path => getPage(path)!);
  expect(pages.filter(p => ["city", "city-service", "areas"].includes(p.kind))).toHaveLength(46);
  expect(pages.filter(p => p.kind === "service")).toHaveLength(98);
  expect(pages.filter(p => p.kind === "article")).toHaveLength(9);
  expect(pages.filter(p => !p.h1).map(p => p.path).sort()).toEqual(["/about/", "/gallery/"]);
  expect(getPage("/../")).toBeUndefined();
});

it("keeps all article text server-readable and all media local and labeled", { timeout: 60_000 }, () => {
  for (const path of paths) {
    const page = getPage(path)!;
    const html = renderMarkdown(page.body);
    const $ = load(html, null, false);
    expect($("h1").length, path).toBe(page.h1 ? 1 : 0);
    expect($("script,style,iframe,input,form,object,embed,video").length, path).toBe(0);
    expect(html, path).not.toMatch(/(?:data:image|\/wp-admin\/|gravatar|googleusercontent|ti-profile|ti-name|ti-review-header|{{business\.)/i);
    expect($("img").length, path).toBe(page.images.length);
    for (const image of $("img")) {
      expect(image.attribs.src, path).toMatch(/^\/(media|wp-content)\//);
      expect(image.attribs.alt, path).toBeDefined();
      expect(Number(image.attribs.width), path).toBeGreaterThan(0);
      expect(Number(image.attribs.height), path).toBeGreaterThan(0);
    }
    for (const link of $("a")) {
      if ($(link).attr("aria-label") || $(link).text().trim() || $(link).find("svg").length) continue;
      expect($(link).find("img").attr("alt")?.trim(), path).toBeTruthy();
    }
  }
});

it("resolves old and modern paths with no embedded EXIF, XMP or IPTC", { timeout: 60_000 }, async () => {
  const assets: AssetIndex = JSON.parse(readFileSync("content/media.json", "utf8"));
  const old = Object.keys(assets).filter(key => !key.startsWith("inline:"));
  expect(old.length).toBeGreaterThanOrEqual(203);
  for (const key of old) expect(assets[key]?.src).toBe(key);
  const files = new Set(Object.values(assets).flatMap(entry => [entry.src, entry.webp]));
  for (const path of files) {
    const file = join("public", path);
    expect(existsSync(file), path).toBe(true);
    const meta = await sharp(file).metadata();
    expect(meta.exif || meta.xmp || meta.iptc, path).toBeUndefined();
    expect(meta.width, path).toBeGreaterThan(0);
    expect(meta.height, path).toBeGreaterThan(0);
  }
  for (const page of paths.map(path => getPage(path)!)) {
    const metadata = JSON.stringify([page.openGraph, page.twitter, page.schema]);
    for (const [url] of metadata.matchAll(/https:\/\/[^"\s]+\/wp-content\/uploads\/[^"\s]+/g)) {
      const target = new URL(url);
      if (target.origin !== new URL(page.canonical).origin) continue;
      expect(assets[target.pathname]?.src, page.path).toBe(target.pathname);
      expect(existsSync(join("public", target.pathname)), page.path).toBe(true);
    }
  }
});
