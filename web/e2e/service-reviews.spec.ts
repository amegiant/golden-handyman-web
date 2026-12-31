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

// Yelp's frame is as wide as our box, carries our class and draws nothing narrower than about 345 px.
const frame = `for (const span of document.querySelectorAll("span.yelp-review")) {
  const box = span.parentNode, card = document.createElement("iframe");
  card.className = "yelp-review";
  card.style.cssText = "border:0;width:" + box.clientWidth + "px;height:" + box.clientHeight + "px";
  span.replaceWith(card);
}`;
const turned: Record<number, number> = { 360: 780, 390: 844, 768: 1024, 1024: 768 };

for (const width of [320, 360, 390, 768, 1024, 1180, 1280, 1440]) {
  test(`shows Yelp's cards whole at ${width} px and after turning the screen`, async ({ page }) => {
    await page.route(/yelp\.com/, route => route.fulfill({ contentType: "text/javascript", body: frame }));
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/tv-mounting-in-the-denver-area/");
    await page.locator(".service-reviews").scrollIntoViewIfNeeded();
    const cards = page.locator(".yelp-card iframe");
    await expect(cards).toHaveCount(2);
    for (const next of [width, turned[width]]) {
      if (!next) continue;
      await page.setViewportSize({ width: next, height: 700 });
      const seen = await cards.evaluateAll(list => list.map(card => {
        const style = getComputedStyle(card), box = card.getBoundingClientRect();
        const others = [...document.querySelectorAll(".service-quotes figure, .yelp-card iframe")].filter(item => item !== card);
        return {
          frame: [style.paddingTop, style.paddingRight, style.borderTopLeftRadius, style.backgroundColor],
          drawn: (card as HTMLElement).offsetWidth >= 359,
          inside: box.left >= 0 && box.right <= innerWidth,
          alone: others.every(item => {
            const other = item.getBoundingClientRect();
            return box.right <= other.left || other.right <= box.left || box.bottom <= other.top || other.bottom <= box.top;
          }),
          uncut: card.parentElement!.clientHeight >= (card as HTMLElement).offsetHeight,
        };
      }));
      const whole = { frame: ["0px", "0px", "0px", "rgba(0, 0, 0, 0)"], drawn: true, inside: true, alone: true, uncut: true };
      expect(seen).toEqual([whole, whole]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }
  });
}
