import { expect, test } from "@playwright/test";

const pages = {
  "/services/outdoor-repairs-installations/deck-repair-painting-staining/": 6,
  "/services/assembly-home-safety/furniture-assembly/": 6,
  "/services/plumbing-fixtures/garbage-disposal-installation/": 6,
  "/services/kitchen-bathroom-fittings/dishwasher-installation/": 6,
  "/services/handyman-repairs/laminate-lvp-installation/": 5,
};

test("the steps of the job are readable between the general steps and the questions", async ({ page }) => {
  for (const [path, count] of Object.entries(pages)) {
    await page.goto(path);
    const steps = page.locator(".service-steps + .service-job li");
    await expect(steps).toHaveCount(count);
    await expect(page.locator(".service-job + .service-faq")).toHaveCount(1);
    for (const width of page.viewportSize()!.width < 768 ? [320, 390, 767] : [768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const step of await steps.all()) {
        await expect(step).toBeVisible();
        const box = (await step.boundingBox())!;
        expect(box.x + box.width, path + " at " + width).toBeLessThanOrEqual(width);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBe(width);
    }
  }
});
