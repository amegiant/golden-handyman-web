import { createHash } from "node:crypto";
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
  // The 181 imported pages, the warranty page and the five city pages and the local business feature the owner added in December 2026.
  expect(paths).toHaveLength(188);
  expect(docs).toHaveLength(paths.length);
  const pages = paths.map(path => getPage(path)!);
  expect(pages.filter(p => ["city", "city-service", "areas"].includes(p.kind))).toHaveLength(51);
  expect(pages.filter(p => p.kind === "service")).toHaveLength(98);
  expect(pages.filter(p => p.kind === "article")).toHaveLength(10);
  expect(pages.filter(p => !p.h1).map(p => p.path).sort()).toEqual(["/gallery/"]);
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

it("shows the real team photo in the hero, on About and in both social previews", () => {
  const home = getPage("/")!;
  const $ = load(renderMarkdown(home.body));
  const photo = $(".gh-hero-visual picture");
  const prefix = "/wp-content/uploads/2026/12/tim-golden-hands-hero-1672";
  const jpeg = prefix + "-1024x576.jpg";
  const webp = "/media/tim-golden-hands-hero-1672-1024x576.webp";
  expect(photo.find("source").attr("srcset")).toBe(webp);
  expect(photo.find("img").attr("src")).toBe(jpeg);
  const alt = "The Tim Golden Hands team beside the work van";
  expect(photo.find("img").attr("alt")).toBe(alt);
  // About shows the same people in one photo, then the owner in his own card.
  const about = getPage("/about/")!;
  const pictures = load(renderMarkdown(about.body))("img");
  expect(pictures).toHaveLength(2);
  expect(pictures.last().attr("alt")).toBe("Tim, owner of Tim Golden Hands");
  expect(pictures.attr("src")).toBe(prefix + ".jpg");
  expect(pictures.attr("alt")).toBe(alt);
  for (const page of [home, about]) {
    expect(page.openGraph["og:image"]?.map(url => new URL(url).pathname)).toEqual([prefix + ".jpg"]);
  }
  // Paths alone did not catch the previous substitute served under the same name.
  const digest = (file: string) => createHash("sha256").update(readFileSync(join("public", file))).digest("hex");
  expect(digest(jpeg)).toBe("a4d5ac0838b3e4072ace5a3d92fbccab1063fdd2b5c7951c04db9ad37c7982ee");
  expect(digest(webp)).toBe("6c17749a907d2e11a89f947c286a9d929f694d593a248f495faca51627d5514e");
  expect(digest(prefix + ".jpg")).toBe("6a53ebfb03941a4ad71fd116e7d72fdd66f4914d1a83589ba1a5cb6fcb071a0d");
});

it("has no drawn character left, and names a photo in the previews and structured data", () => {
  const spark = /golden.?spark|desk-animation|desk-motion/i;
  expect(readdirSync("public", { recursive: true }).filter(file => spark.test(String(file)))).toEqual([]);
  expect(readFileSync("content/media.json", "utf8")).not.toMatch(spark);
  for (const path of paths) {
    const page = getPage(path)!;
    // The imported theme CSS still names the old player. Service pages never load it.
    expect(JSON.stringify({ ...page, css: "" }), path).not.toMatch(spark);
    const previews = page.openGraph["og:image"] ?? [];
    const main = page.schema.find(node => String(node["@id"]).endsWith("#primaryimage"));
    if (main) expect(main.contentUrl, path).toBe(main.url);
    if (page.kind === "service" && previews.length && !previews[0]!.includes("brand-logo")) expect(main?.url, path).toBe(previews[0]);
    for (const url of previews) expect(existsSync(join("public", new URL(url).pathname)), path).toBe(true);
  }
});

it("keeps the original Gallery background photo in its own section", () => {
  const name = "5C8DC75F-B053-4DF9-A93F-9E4BB48830C1.png";
  const $ = load(renderMarkdown(getPage("/gallery/")!.body));
  const picture = $(".gh-gallery-intro > picture");
  expect(picture).toHaveLength(1);
  expect(picture.find("img").attr("src")).toBe("/wp-content/uploads/2024/12/" + name);
  expect(picture.find("source").attr("srcset")).toBe("/media/" + name.split(".")[0] + ".webp");
});

it("maps only reviewed external brands to local images without source parameters", () => {
  const assets: AssetIndex = JSON.parse(readFileSync("content/media.json", "utf8"));
  const brands = Object.keys(assets).filter(key => key.startsWith("https://"));
  const copies = new Set(brands.map(key => assets[key]!.src));
  expect(copies.size).toBe(brands.length);
  expect(copies.size).toBeGreaterThanOrEqual(114);
  for (const key of brands) {
    const url = new URL(key);
    expect(key).toBe(url.origin + url.pathname);
    expect(assets[key]!.src).toMatch(/^\/media\/brand-\d{3}\.png$/);
    expect(assets[key]!.webp).toBe(assets[key]!.src.replace(/\.png$/, ".webp"));
  }
  const placed = paths.flatMap(path => getPage(path)!.images.map(i => i.src)).filter(src => src.startsWith("/media/brand-"));
  expect(placed.length).toBeGreaterThanOrEqual(190);
  expect(new Set(placed)).toEqual(copies);
});

it.each([
  ["kitchen-bathroom-fittings/bathroom-accessory-mounting", "050", "Amerock"],
  ["kitchen-bathroom-fittings/cabinet-handle-replacement", "050", "Amerock"],
  ["kitchen-bathroom-fittings/cabinet-hinge-adjustment", "050", ""],
  ["assembly-home-safety/prefabricated-shed-assembly", "082", ""],
] as const)("serves the reviewed mark locally with its original alt on %s", (slug, id, alt) => {
  const page = getPage("/services/" + slug + "/")!;
  const $ = load(renderMarkdown(page.body));
  const base = "/media/brand-" + id;
  const image = $('picture img[src="' + base + '.png"]');
  expect(image).toHaveLength(1);
  expect(image.attr("alt")).toBe(alt);
  const picture = image.parent();
  expect(picture.find("source").attr("srcset")).toBe(base + ".webp");
  expect(picture.find("source").attr("type")).toBe("image/webp");
  expect(picture.toString()).not.toMatch(/https?:|\b(?:title|data-source|data-credit)=/i);
});

it("resolves old and modern paths with no embedded EXIF, XMP or IPTC", { timeout: 60_000 }, async () => {
  const assets: AssetIndex = JSON.parse(readFileSync("content/media.json", "utf8"));
  const old = Object.keys(assets).filter(key => !key.startsWith("inline:") && !key.startsWith("https://"));
  expect(old.length).toBeGreaterThanOrEqual(133);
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
