import { expect, test } from "@playwright/test";

test("About shows the whole team beside the text, and below it on narrow screens", async ({ page }) => {
  await page.goto("/about/");
  const intro = page.locator(".gh-about-intro");
  const team = intro.locator(".gh-about-team");
  const image = intro.locator("img");
  const cards = page.locator(".gh-about-benefits .about-icon");
  await expect(cards).toHaveCount(5);
  await expect(page.locator("main h1")).toHaveText("About Tim Golden Hands");
  await expect(intro.getByRole("link", { name: "Request an estimate" })).toHaveAttribute("href", "/contact/#gh-request-section");
  await expect(image).toHaveCount(1);
  await expect(image).toHaveCSS("object-position", "42% 30%");
  await expect(image).toHaveCSS("object-fit", "cover");
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs).toBeVisible();
  await expect(intro).toHaveCSS("background-color", "rgb(244, 245, 241)");
  const panels = page.locator(".gh-about-benefits li");
  await expect(panels).toHaveCount(5);
  await expect(panels.first()).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(page.locator(".gh-about-benefits h3").first()).toHaveCSS("font-size", "18px");
  await expect(page.locator(".gh-about-benefits p").first()).toHaveCSS("font-size", "16px");
  const sizes = page.viewportSize()!.width < 768 ? [320, 390, 600, 767] : [768, 820, 1024, 1239, 1240, 1440];
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const photo = (await team.boundingBox())!;
    const copy = (await intro.locator(":scope > :first-child").boundingBox())!;
    const trail = (await crumbs.boundingBox())!;
    expect(trail.y + trail.height).toBeLessThanOrEqual(copy.y + 1);
    // The three faces stand between 22% and 70% of the width of the photo.
    const [from, to] = await image.evaluate(async (el: HTMLImageElement) => {
      await el.decode();
      const { width, height } = el.getBoundingClientRect();
      const part = width / (el.naturalWidth * Math.max(width / el.naturalWidth, height / el.naturalHeight));
      return [(1 - part) * .42, (1 - part) * .42 + part];
    });
    expect(from).toBeLessThan(0.22);
    expect(to).toBeGreaterThan(0.7);
    if (width < 1240) {
      expect(photo.y).toBeCloseTo(copy.y + copy.height, 0);
      expect(photo.width).toBeCloseTo(copy.width, 0);
    } else {
      expect(photo.x).toBeCloseTo(copy.x + copy.width, 0);
      expect(photo.y).toBeCloseTo(copy.y, 0);
      expect(photo.height).toBeCloseTo(copy.height, 0);
    }
    const positions = await cards.evaluateAll(nodes =>
      nodes.map(icon => Math.round(icon.getBoundingClientRect().top)));
    if (width < 768) expect(new Set(positions).size).toBe(5);
    else {
      expect(new Set(positions.slice(0, 3)).size).toBe(1);
      expect(positions[3]).toBeGreaterThan(positions[0]!);
      expect(positions[4]).toBe(positions[3]);
      const boxes = await panels.evaluateAll(nodes => nodes.map(el => el.getBoundingClientRect().toJSON()));
      for (const box of boxes) expect(box.width).toBeCloseTo(boxes[0].width, 0);
      for (const row of [boxes.slice(0, 3), boxes.slice(3)]) {
        expect(new Set(row.map(box => box.height)).size).toBe(1);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
