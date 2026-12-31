import { expect, test } from "@playwright/test";

const path = "/services/kitchen-bathroom-fittings/dishwasher-installation/";

for (const choice of [undefined, "declined"]) {
  test(`asks Yelp for its card only near the reviews${choice ? " and never after a decline" : ""}`, async ({ page }) => {
    const asked: string[] = [];
    await page.route(/yelp\.com/, route => {
      asked.push(route.request().url());
      return route.abort();
    });
    if (choice) await page.addInitScript(value => localStorage.setItem("gh-measurement-v1", value), choice);
    await page.goto(path, { waitUntil: "networkidle" });
    expect(asked).toEqual([]);
    const reviews = page.locator(".service-reviews");
    await reviews.scrollIntoViewIfNeeded();
    if (choice) await page.waitForTimeout(500);
    else await expect.poll(() => asked).toEqual(["https://www.yelp.com/embed/widgets.js"]);
    if (choice) expect(asked).toEqual([]);
    // The links stay when the card can't load.
    await expect(reviews.getByRole("link", { name: "review", exact: true })).toHaveAttribute("href", /\?hrid=mTpv86jo2ieT8en0CofM_Q$/);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}
