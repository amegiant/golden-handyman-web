import { expect, test } from "@playwright/test";
import { load } from "cheerio";
import { gzipSync } from "node:zlib";
import paths from "../scripts/performance/pages.json" with { type: "json" };
import { budget } from "../scripts/performance/limits";
import { business } from "../src/config/business";

test("keeps complete server HTML and loads only the small entry on the ten public controls", async ({ request }, info) => {
  test.skip(info.project.name !== "390", "This pass tests the HTTP response independently of screen width");
  test.setTimeout(60_000);
  const scripts = new Set<string>();
  for (const path of paths) {
    const response = await request.get(path + "?utm_source=fixture", { maxRedirects: 0 });
    expect(response.status(), path).toBe(200);
    expect(response.headers()["x-robots-tag"], path).toBe("noindex");
    const $ = load(await response.text());
    expect($("link[rel=canonical]").attr("href"), path).toBe(business.origin + path);
    expect($("main").text().trim().length, path).toBeGreaterThan(50);
    expect($("main script[type='application/ld+json']").length, path).toBeGreaterThan(0);
    expect($("script").not('[type="application/ld+json"]'), path).toHaveLength(1);
    const entry = $("script[type=module]").attr("src");
    expect(entry, path).toMatch(/^\/enhance\/public-[\w-]+\.js$/);
    scripts.add(entry!);
    expect($('link[as="script"],link[rel="modulepreload"]')).toHaveLength(0);
  }
  expect(scripts.size).toBe(1);
  const bundle = await request.get([...scripts][0]!);
  expect(bundle.status()).toBe(200);
  expect(gzipSync(await bundle.body()).length).toBeLessThanOrEqual(budget.scriptGzipBytes);
  expect(await bundle.text()).not.toMatch(/CRM_SITE_TOKEN|META_CAPI_TOKEN|LEAD_ALERT_URL|LEAD_ALERT_SIGNING_KEY/);
});

test("mobile menu overlays the page without moving the first content block", async ({ page }, info) => {
  test.skip(info.project.name !== "390", "Mobile disclosure");
  await page.goto("/", { waitUntil: "networkidle" });
  const first = page.locator("main h1").first();
  const position = await first.boundingBox();
  const toggle = page.locator(".menu-toggle > summary");
  await expect(page.locator("#main-navigation")).toBeHidden();
  await toggle.press("Tab");
  await expect(page.locator(".service-search > summary")).toBeFocused();
  await toggle.click();
  await expect(page.locator("#main-navigation")).toBeVisible();
  expect((await first.boundingBox())!.y).toBe(position!.y);
  await toggle.press("Tab");
  await expect(page.locator("#main-navigation a").first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(page.locator("#main-navigation")).toBeHidden();
});
