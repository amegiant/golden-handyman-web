import { expect, test } from "@playwright/test";
import rules from "../redirects.json" with { type: "json" };
import { business } from "../src/config/business";
import { getPage } from "../src/content/pages";
import { parseSitemap } from "../scripts/inventory/parse";
import { templatePaths } from "./template-paths";

test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "390", "HTTP checks are independent of viewport.");
});

test("answers all legacy rules without leaving this site", async ({ request, baseURL }) => {
  test.setTimeout(120_000);
  const rows: [string, string | null][] = Object.entries(rules.paths);
  for (const [key, values] of [
    ["p", rules.posts], ["page_id", rules.posts], ["cat", rules.categories], ["feed", rules.feeds],
  ] as const) {
    for (const [id, target] of Object.entries(values)) rows.push(["/?" + key + "=" + id, target]);
  }
  for (const [path, target] of rows) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(target ? 301 : 404);
    const location = response.headers().location;
    if (target) expect(new URL(location!, baseURL).href, path).toBe(baseURL + target);
    else expect(location, path).toBeUndefined();
    await response.dispose();
  }
});

test("returns 410 only for retired service pages, with a link to the directory", async ({ request }) => {
  for (const path of rules.gone) {
    for (const method of ["GET", "HEAD"]) {
      const response = await request.fetch(path, { method, maxRedirects: 0 });
      expect(response.status(), path).toBe(410);
      expect(response.headers().location).toBeUndefined();
      expect(response.headers()["x-robots-tag"]).toBe("noindex");
      if (method === "HEAD") expect(await response.body()).toHaveLength(0);
      else expect(await response.text()).toContain('href="/services/"');
      await response.dispose();
    }
  }
});

test("shows the regular 404 for unavailable WordPress IDs and comment feeds", async ({ page, request }) => {
  for (const path of ["/?p=999999999", "/?cat=999999999", "/index.php?page_id=999999999",
    "/comments/feed/", "/wp-commentsrss2.php", "/?feed=comments-atom"]) {
    const head = await request.head(path, { maxRedirects: 0 });
    expect(head.status(), path).toBe(404);
    expect(head.headers()["x-robots-tag"]).toBe("noindex");
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    expect(response?.request().redirectedFrom()).toBeNull();
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("search", { name: "Find a service" })).toBeVisible();
    await expect(page.locator("main a.phone-link")).toHaveAttribute("href", business.tel);
  }
});

test("keeps missing WordPress links internal behind an HTTPS proxy", async ({ request }) => {
  const headers = { "x-forwarded-proto": "https", "x-forwarded-host": "site.example.invalid" };
  for (const method of ["GET", "HEAD"]) {
    for (const path of ["/comments/feed/", "/?p=999999999", "/index.php?page_id=999999999"]) {
      const response = await request.fetch(path, { method, headers, maxRedirects: 0 });
      expect(response.status(), method + " " + path).toBe(404);
      expect(response.headers().location).toBeUndefined();
      expect(response.headers()["x-robots-tag"]).toBe("noindex");
      expect(response.headers()["cache-control"]).toContain("no-store");
      const body = await response.text();
      if (method === "GET") {
        expect(body).toContain("Page not found");
        expect(body).toContain("Find a service");
      } else expect(body).toBe("");
      await response.dispose();
    }
    const redirect = await request.fetch("/about", { method, headers, maxRedirects: 0 });
    expect(redirect.status()).toBe(301);
    expect(new URL(redirect.headers().location!, business.origin).href).toBe(business.origin + "/about/");
    await redirect.dispose();
  }
});

test("serves XML, the declared index and original social tags in the document head", async ({ request, page }) => {
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Sitemap: " + business.origin + "/sitemap_index.xml");
  const index = await request.get("/sitemap_index.xml");
  expect(index.headers()["content-type"]).toMatch(/^application\/xml/);
  const maps = parseSitemap(await index.text()).locations;
  expect(maps).toHaveLength(2);
  for (const url of maps) {
    const response = await request.get(new URL(url).pathname);
    expect(response.status()).toBe(200);
    expect(parseSitemap(await response.text()).kind).toBe("urls");
  }
  test.setTimeout(60_000);
  for (const path of templatePaths.filter(path => ["/", "/services/", "/blog/", "/privacy/"].includes(path) || path.startsWith("/2026/"))) {
    const source = getPage(path)!;
    await page.goto(path);
    await expect(page.locator('head meta[name="robots"]')).toHaveAttribute("content", source.robots);
    const article = page.locator('head meta[property="article:published_time"]');
    const modified = page.locator('head meta[property="article:modified_time"]');
    await expect(article).toHaveCount(source.kind === "article" ? 1 : 0);
    await expect(modified).toHaveCount(["blog", "privacy"].includes(source.kind) ? 0 : 1);
    for (const [attr, fields] of [["property", source.openGraph], ["name", source.twitter]] as const) {
      for (const [key, values] of Object.entries(fields)) {
        const tags = page.locator("head meta[" + attr + '="' + key + '"]');
        expect(await tags.evaluateAll(nodes => nodes.map(n => n.getAttribute("content")))).toEqual(values);
      }
    }
  }
});
