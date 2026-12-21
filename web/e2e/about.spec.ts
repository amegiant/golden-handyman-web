import { expect, test } from "@playwright/test";

test("About keeps the two-column portrait through tablet widths", async ({ page }) => {
  await page.goto("/about/");
  const intro = page.locator(".gh-about-intro");
  const portrait = intro.locator(".gh-about-portrait");
  const cards = page.locator(".gh-about-benefits .info-icon-content img");
  await expect(cards).toHaveCount(5);
  await expect(portrait.locator("img")).toHaveCSS("object-position", "50% 0%");
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  await expect(page.locator(".gh-about-benefits h3").first()).toHaveCSS("font-size", "18px");
  const sizes = page.viewportSize()!.width < 768 ? [320, 390, 767] : [768, 820, 920, 921, 1440];
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const photo = (await portrait.boundingBox())!;
    const copy = (await intro.locator(":scope > :first-child").boundingBox())!;
    const positions = await cards.evaluateAll(nodes =>
      nodes.map(img => Math.round(img.getBoundingClientRect().top)));
    if (width < 768) {
      expect(photo.y).toBeCloseTo(copy.y + copy.height, 0);
      expect(photo.width).toBe(width);
      expect(photo.height).toBe(330);
      expect(new Set(positions).size).toBe(5);
    } else {
      expect(photo.x).toBeCloseTo(copy.x + copy.width, 0);
      expect(photo.y).toBeCloseTo(copy.y, 0);
      expect(photo.height).toBeCloseTo(copy.height, 0);
      expect(new Set(positions.slice(0, 3)).size).toBe(1);
      expect(positions[3]).toBeGreaterThan(positions[0]!);
      expect(positions[4]).toBe(positions[3]);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
