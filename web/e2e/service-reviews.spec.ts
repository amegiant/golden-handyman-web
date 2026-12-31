import { expect, test } from "@playwright/test";

for (const [path, count] of [
  ["/tv-mounting-in-the-denver-area/", 3],
  ["/services/assembly-home-safety/ikea-furniture-assembly/", 3],
] as const) {
  test(`shows Google reviews on ${path} and asks no other site for them`, async ({ page }) => {
    const asked: string[] = [];
    page.on("request", request => { if (request.url().includes("yelp.")) asked.push(request.url()); });
    for (const width of [360, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const reviews = page.locator(".service-reviews");
      await reviews.scrollIntoViewIfNeeded();
      await expect(reviews.getByRole("link", { name: /^Read on Google/ })).toHaveCount(count);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
    expect(asked).toEqual([]);
  });
}
