import { expect, it } from "vitest";
import { NextRequest } from "next/server";
import rules from "../../redirects.json";
import { paths } from "@/content/pages";
import { proxy } from "@/proxy";

const match = (path: string, method = "GET") => proxy(new NextRequest("http://localhost" + path, { method }));
const rows: [string, string | null][] = [
  ...Object.entries(rules.paths),
  ...Object.entries(rules.posts).flatMap(([id, target]): [string, string][] => [
    ["/?p=" + id, target], ["/?page_id=" + id, target],
  ]),
  ...Object.entries(rules.categories).map(([id, target]): [string, string] => ["/?cat=" + id, target]),
  ...Object.entries(rules.feeds).map(([feed, target]): [string, string | null] => ["/?feed=" + feed, target]),
];

it.each(rows)("resolves %s without redirect chains", (path, target) => {
  for (const method of ["GET", "HEAD"]) {
    const response = match(path, method);
    expect(response?.status).toBe(target ? 301 : 404);
    expect(response?.headers.get("location")).toBe(target ? "http://localhost" + target : null);
    if (target) {
      expect([...paths, "/sitemap_index.xml"]).toContain(target);
      expect(match(target)).toBeUndefined();
    }
  }
});

it("leaves public pages and non-navigation requests alone", () => {
  for (const path of paths) expect(match(path)).toBeUndefined();
  for (const path of ["/?ref=test", "/?p=constructor", "/?feed=__proto__", "/?p=//example.invalid",
    "/does-not-exist/", "/wp-content/uploads/image.jpg", "/about/?p=12"]) {
    expect(match(path)).toBeUndefined();
  }
  expect(match("/?p=12", "POST")).toBeUndefined();
  expect(match("/?s=wall+repair%26q%3Dother")?.headers.get("location")).toBe("http://localhost/search/?q=wall+repair%26q%3Dother");
  expect(match("/index.php?page_id=12&url=https://example.invalid")?.headers.get("location")).toBe("http://localhost/");
  expect(match("/?paged=2")?.headers.get("location")).toBe("http://localhost/blog/");
});

it("keeps only verified service aliases and retired paths out of the normal router", () => {
  for (const [source, target] of [
    ["/services/service-areas/centennial/tv-mounting/", "/tv-mounting-in-the-denver-area/"],
    ["/services/service-areas/greenwood-village/flooring-installation/", "/services/handyman-repairs/laminate-lvp-installation/"],
    ["/services/doors-window-screens/lock-rekeying/", "/services/doors-window-screens/deadbolt-installation/"],
  ] as const) {
    const res = match(source + "?url=https://example.invalid&ref=test");
    expect(res?.status).toBe(301);
    expect(res?.headers.get("location")).toBe("http://localhost" + target);
    expect(match(source, "POST")).toBeUndefined();
  }
  expect(match("/services/service-areas/centennial/unknown-repair/")).toBeUndefined();
  expect(rules.gone).toContain("/services/service-areas/centennial/tile-installation/");
  for (const path of rules.gone) {
    expect(paths).not.toContain(path);
    expect(rules.paths).not.toHaveProperty(path);
    for (const variant of [path, path.slice(0, -1)]) {
      for (const method of ["GET", "HEAD"]) {
        const response = match(variant + "?ref=test", method);
        expect(response?.status).toBe(410);
        expect(response?.headers.get("location")).toBeNull();
        expect(response?.headers.get("x-robots-tag")).toBe("noindex");
      }
      expect(match(variant, "POST")).toBeUndefined();
    }
  }
});

it("routes dated post feeds directly to their own article", () => {
  const posts = paths.filter(path => /^\/\d{4}\/\d{2}\/\d{2}\//.test(path));
  expect(posts.length).toBeGreaterThan(0);
  for (const path of posts) {
    for (const suffix of ["feed/", "feed"]) {
      const response = match(path + suffix);
      expect(response?.status).toBe(301);
      expect(response?.headers.get("location")).toBe("http://localhost" + path);
    }
  }
});

it("serves the noindex 404 for missing WordPress references, including queries on the homepage", () => {
  for (const path of ["/?p=999999999", "/?page_id=999999999", "/?cat=999999999", "/index.php?p=999999999",
    "/comments/feed", "/comments/feed/rss2/", "/wp-commentsrss2.php", "/?feed=comments-rss2", "/?feed=comments-atom"]) {
    for (const method of ["GET", "HEAD"]) {
      const response = match(path, method);
      expect(response?.status, path).toBe(404);
      expect(response?.headers.get("location")).toBeNull();
      expect(response?.headers.get("x-robots-tag")).toBe("noindex");
      expect(response?.headers.get("x-middleware-rewrite")).toBe("http://localhost/404/");
    }
  }
});

it("normalizes each A1 variant and legacy alias in one step", () => {
  for (const path of [...paths, "/partners/"]) {
    if (path === "/") continue;
    expect(path.endsWith("/")).toBe(true);
    const response = match(path.slice(0, -1) + "?ref=fixture");
    expect(response?.status, path).toBe(301);
    expect(response?.headers.get("location")).toBe("http://localhost" + path + "?ref=fixture");
    expect(match(path)).toBeUndefined();
  }
  for (const [path, target] of Object.entries(rules.paths)) {
    const response = match(path.endsWith("/") ? path.slice(0, -1) : path + "/");
    expect(response?.status, path).toBe(target ? 301 : 404);
    expect(response?.headers.get("location")).toBe(target ? "http://localhost" + target : null);
  }
  expect(match("/robots.txt/")?.headers.get("location")).toBe("http://localhost/robots.txt");
  expect(match("/api/lead", "POST")).toBeUndefined();
});
