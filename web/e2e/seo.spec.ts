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
    expect(response.status(), path).toBe(target ? 301 : 410);
    const location = response.headers().location;
    if (target) expect(new URL(location!, baseURL).href, path).toBe(baseURL + target);
    else expect(location, path).toBeUndefined();
    await response.dispose();
  }
});

test("serves XML, the declared index and original social tags in the document head", async ({ request, page }) => {
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain("Sitemap: " + business.origin + "/sitemap_index.xml");
  const index = await request.get("/sitemap_index.xml");
  expect(index.headers()["content-type"]).toMatch(/^application\/xml/);
  const maps = parseSitemap(await index.text()).locations;
  expect(maps).toHaveLength(3);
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
