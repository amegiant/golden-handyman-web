import { expect, it } from "vitest";
import { load } from "cheerio";
import pages from "./pages.json";
import { getPage } from "../../src/content/pages";
import { publicDocument, publicPath } from "./document";
import { budget, median, syntheticINP, violations } from "./limits";
import { gridCrop } from "./thumbnail";

it("covers ten distinct controls with three separate service pages", () => {
  expect(pages).toHaveLength(10);
  expect(new Set(pages)).toHaveLength(10);
  const types = pages.map(p => getPage(p)?.kind);
  expect(types).toEqual(["home", "city", "city", "service", "service", "service", "tv", "article", "gallery", "contact"]);
});

it("rejects missing or over-budget samples at strict CI boundaries", () => {
  const keys = ["lcpMs", "cls", "inpMs", "scriptGzipBytes"] as const;
  expect(budget).toEqual({ lcpMs: 2000, cls: 0.05, inpMs: 200, scriptGzipBytes: 100000 });
  for (const key of keys) {
    expect(violations(budget, [key])).toEqual([]);
    for (const sample of [budget[key] + 0.001, undefined, NaN, -1]) {
      expect(violations({ [key]: sample }, [key])).toEqual([key]);
    }
  }
});

it("aggregates by interaction and keeps the slowest interaction on a short visit", () => {
  const values = [{ interactionId: 0, duration: 999 }, { interactionId: 4, duration: 32 },
    { interactionId: 4, duration: 96 }, { interactionId: 7, duration: 48 }];
  expect(syntheticINP(values)).toBe(96);
  expect(() => syntheticINP([])).toThrow();
  expect(median([2001, 1333, 1700])).toBe(1700);
  expect(() => median([NaN])).toThrow();
});

it("transforms only complete public pages, preserving HTML, structured data, fallback images and forms", () => {
  const assets = { entry: "/enhance/public-sample.js", mobile: { "/media/full.webp": "/enhance/mobile.webp" } };
  const html = '<html><head><title>Sample</title><link rel="preload" as="script" href="/old.js"></head>' +
    '<body><div data-search-root></div><main id="main"><h1>Sample</h1><form><input required></form>' +
    '<script type="application/ld+json">{"public":true}</script><picture><source srcset="/media/full.webp">' +
    '<img src="/sample.jpg" alt="Sample"></picture></main><script>self.__next_f=[]</script></body></html>';
  const $ = load(publicDocument(html, assets));
  expect($("title").text()).toBe("Sample");
  expect($("h1").text()).toBe("Sample");
  expect($("form input[required]")).toHaveLength(1);
  expect($("script[type='application/ld+json']").text()).toBe('{"public":true}');
  expect($("script[type='module']").attr("src")).toBe(assets.entry);
  expect($("link[as='script']")).toHaveLength(0);
  expect($.html()).not.toContain("__next_f");
  expect($("source").first().attr("srcset")).toBe("/enhance/mobile.webp");
  expect($("img").attr("alt")).toBe("Sample");
  expect(() => publicDocument("<main></main>", assets)).toThrow();
});

it("preserves the chosen focal point in portrait and landscape 4:3 crops", () => {
  expect(gridCrop(768, 1024, "50% 40%")).toEqual({ left: 0, top: 179, width: 768, height: 576 });
  expect(gridCrop(1440, 675, "25% 50%")).toEqual({ left: 135, top: 0, width: 900, height: 675 });
  expect(gridCrop(768, 576)).toEqual({ left: 0, top: 0, width: 768, height: 576 });
  expect(() => gridCrop(768, 576, "50% 150%")).toThrow();
});

it("uses responsive thumbnails only inside grids and keeps the uncropped original for zoom", () => {
  const full = "/media/project.webp";
  const grid = { [full]: "/enhance/a.webp 384w, /enhance/b.webp 512w, /enhance/c.webp 640w" };
  const assets = { entry: "/enhance/public-sample.js", mobile: {}, grid };
  const frame = '<div data-full="' + full + '"><picture><source srcset="' + full + '"><img src="' + full + '"></picture></div>';
  const html = '<div data-search-root></div><main id="main"><div class="work-grid" data-count="4">' + frame +
    '</div><div class="work-grid" data-count="1">' + frame + '</div>' + frame + '</main>';
  const $ = load(publicDocument(html, assets));
  expect($("source[sizes]")).toHaveLength(1);
  expect($("source").first().attr("sizes")).toContain("calc(50vw - 26px)");
  expect($("source").first().attr("srcset")).toBe(grid[full]);
  expect($("source").last().attr("srcset")).toBe(full);
  expect($("[data-full]").first().attr("data-full")).toBe(full);
  expect($("img").first().attr("src")).toBe(full);
});

it("never sends legacy queries, private paths or customer parameters to the local renderer", () => {
  const paths = new Set(["/", "/partners/"]);
  expect(publicPath("/?utm_source=sample&ref=fixture", paths)).toBe("/");
  expect(publicPath("/partners/", paths)).toBe("/partners/");
  for (const path of ["/?p=1", "/?feed=rss", "/?s=test", "//example.invalid/", "/api/lead", "/admin/", "/missing/"]) {
    expect(publicPath(path, paths)).toBeUndefined();
  }
});
