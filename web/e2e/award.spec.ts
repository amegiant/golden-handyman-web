import { expect, test } from "@playwright/test";

const box = (node: Element) => node.getBoundingClientRect().toJSON() as DOMRect;

test("the award stands beside the facts on a phone and below them on a wide screen", async ({ page }) => {
  const phone = page.viewportSize()!.width < 768;
  for (const path of ["/", "/handyman-louisville/", "/handyman-denver/", "/services/service-areas/centennial/"]) {
    await page.goto(path);
    const trust = page.locator(".trust");
    const award = trust.locator(".award");
    await expect(award).toHaveCount(1);
    await expect(award).toHaveAttribute("rel", "nofollow noopener");
    await award.locator("img").evaluate((img: HTMLImageElement) => img.decode());
    await page.evaluate(() => document.fonts.ready);
    for (const width of phone ? [320, 360, 375, 393, 430, 440, 441, 600, 700] : [768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const where = path + " at " + width;
      const badge = await award.locator("img").evaluate(box);
      const block = await trust.evaluate(box);
      const facts = await trust.locator(".trust-fact").evaluateAll(nodes => nodes.map(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...range.getClientRects()].map(rect => rect.toJSON() as DOMRect);
      }));
      const ratings = await trust.locator(".trust-ratings").evaluate(node => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...range.getClientRects()].map(rect => rect.toJSON() as DOMRect);
      });
      for (const text of [...facts.flat(), ...ratings]) {
        expect(text.right <= badge.left || text.bottom <= badge.top + 3 || text.left >= badge.right, where).toBe(true);
      }
      const actions = await page.locator(".gh-actions").first().evaluate(box);
      expect(badge.top, where).toBeGreaterThan(actions.bottom);
      expect(badge.right, where).toBeLessThanOrEqual(block.right + 1);
      if (width <= 440) expect(badge.bottom, where).toBeCloseTo(block.bottom, 0);
      else expect(badge.top, where).toBeGreaterThan(Math.max(...facts.flat().map(rect => rect.bottom)));
      // At 768 the home page is wider than the window in some browsers, with or without the award.
      if (width !== 768) expect(await page.evaluate(() => document.documentElement.scrollWidth), where).toBe(width);
    }
  }
});

test("About shows the award in one card between the team photo and the people", async ({ page }) => {
  await page.goto("/about/");
  const card = page.locator(".award-card");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Winner, Handyman, Centennial, CO");
  for (const width of page.viewportSize()!.width < 768 ? [320, 393, 767] : [768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    const place = await card.evaluate(box);
    const intro = await page.locator(".gh-about-intro").evaluate(box);
    const title = await page.locator("#gh-meet-the-team").evaluate(box);
    expect(place.top).toBeGreaterThan(intro.bottom + 20);
    expect(place.bottom).toBeLessThan(title.top - 20);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("service pages keep their block without the award", async ({ page }) => {
  await page.goto("/services/drywall-repair/");
  await expect(page.locator(".trust")).toHaveCount(1);
  await expect(page.locator(".award")).toHaveCount(0);
});
