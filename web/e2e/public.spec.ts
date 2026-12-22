import { expect, test } from "@playwright/test";
import { pages } from "./pages";
import { business } from "../src/config/business";

for (const [url, selector, file] of [
  ["/", ".home-who", "DC2E50C9-0F3E-4958-A08D-2E69614840C3.png"],
  ["/about/", ".gh-about-portrait", "DC2E50C9-0F3E-4958-A08D-2E69614840C3.png"],
] as const) {
  test(`renders the original local photo on ${url}`, async ({ page, baseURL }) => {
    await page.goto(url);
    const image = page.locator(selector + " > picture img");
    await image.scrollIntoViewIfNeeded();
    await expect(image).toBeVisible();
    await expect(image).toHaveAttribute("src", new RegExp("/" + file.replace(".", "\\.") + "$"));
    await image.evaluate(node => (node as HTMLImageElement).decode());
    const current = new URL(await image.evaluate(node => (node as HTMLImageElement).currentSrc));
    expect(current.origin).toBe(baseURL);
    expect(current.pathname).toMatch(/^\/(?:media|enhance)\/.+\.webp$/);
    expect((await image.boundingBox())!.height).toBeGreaterThan(140);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("the gallery starts with breadcrumbs and a light introduction above the filters", async ({ page }) => {
  await page.goto("/gallery/");
  const intro = page.locator(".gh-gallery-intro");
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs).toBeVisible();
  await expect(intro.locator("h1")).toHaveText("Our Gallery");
  await expect(intro.locator("picture")).toHaveCount(0);
  await expect(intro).toHaveCSS("background-color", "rgb(255, 255, 255)");
  const trail = (await crumbs.boundingBox())!;
  const panel = (await intro.boundingBox())!;
  expect(trail.y + trail.height).toBeLessThanOrEqual(panel.y + 1);
  expect(panel.y + panel.height).toBeLessThanOrEqual((await page.locator(".work-filters").boundingBox())!.y + 1);
});

for (const [slug, selector, property, value] of [
  ["handyman-repairs/blind-installation", ".gh-brand-ink", "filter", "brightness(0)"],
  ["tv-entertainment-setup/mantel-floating-shelf-installation", ".gh-brand-backdrop", "background-color", "rgb(38, 55, 46)"],
  ["assembly-home-safety/baby-furniture-assembly", ".gh-baby-logo-cell img", "object-fit", "contain"],
] as const) {
  test(`respects the source brand treatment on ${slug}`, async ({ page }) => {
    await page.goto("/services/" + slug + "/");
    await page.locator(".service-more > summary").click();
    const entry = page.locator(selector).first();
    await entry.scrollIntoViewIfNeeded();
    await expect(entry).toBeVisible();
    await expect(entry).toHaveCSS(property, value);
    const logo = page.locator('img[src^="/media/brand-"]').first();
    await logo.scrollIntoViewIfNeeded();
    await logo.evaluate(node => (node as HTMLImageElement).decode());
    expect((await logo.boundingBox())!.width).toBeLessThan(page.viewportSize()!.width);
  });
}

for (const { name, url, heading } of pages) {
  test.describe(`${name} without JavaScript`, () => {
    test.use({ javaScriptEnabled: false });

    test("renders server content, a working phone link and a responsive layout", async ({ page }) => {
      const response = await page.goto(url);
      expect(response?.status()).toBe(200);
      expect(response?.headers()["x-robots-tag"]).toBe("noindex");
      expect(new URL(page.url()).pathname).toBe(url);
      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toBeVisible();
      await expect(h1).toHaveText(heading);
      // The home page asks for an email. Its phone link stays in the header or the bar below.
      const phone = name === "home" ? page.getByRole("group", { name: "Quick contact" }).getByRole("link", { name: /^Call/ })
        : page.getByRole("main").getByRole("link", { name: /call now/i }).first();
      await expect(phone).toHaveAttribute("href", business.tel);
      if (name !== "home") await expect(phone).toContainText(business.phone);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  });

  test(`${name} loads locally without third-party requests or browser errors`, async ({ page, baseURL }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => {
      const request = new URL(route.request().url());
      if (request.origin === baseURL) return route.continue();
      errors.push(request.hostname);
      return route.abort();
    });
    await page.goto(url, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    expect(await page.evaluate(async () => {
      await document.fonts.ready;
      return Array.from(document.fonts).some(f => f.family.includes("Poppins") && f.status === "loaded");
    })).toBe(true);
    expect(errors).toEqual([]);
  });
}
