import { expect, test } from "@playwright/test";

test("About shows the team above the portrait and keeps two columns through tablet widths", async ({ page }) => {
  await page.goto("/about/");
  const intro = page.locator(".gh-about-intro");
  const team = intro.locator(".gh-about-team img");
  const portrait = intro.locator(".gh-about-portrait");
  const cards = page.locator(".gh-about-benefits .about-icon");
  await expect(cards).toHaveCount(5);
  await expect(page.locator("main h1")).toHaveText("About Tim Golden Hands");
  await expect(intro.getByRole("link", { name: "Request an estimate" })).toHaveAttribute("href", "/contact/#gh-request-section");
  const image = portrait.locator("img");
  await expect(image).toHaveCSS("object-position", "50% 0%");
  await expect(image).toHaveCSS("object-fit", "cover");
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs).toBeVisible();
  await expect(intro).toHaveCSS("background-color", "rgb(244, 245, 241)");
  const panels = page.locator(".gh-about-benefits li");
  await expect(panels).toHaveCount(5);
  await expect(panels.first()).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(page.locator(".gh-about-benefits h3").first()).toHaveCSS("font-size", "18px");
  await expect(page.locator(".gh-about-benefits p").first()).toHaveCSS("font-size", "16px");
  const sizes = page.viewportSize()!.width < 768 ? [320, 390, 600, 767] : [768, 820, 920, 921, 1024, 1025, 1440];
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const group = (await team.boundingBox())!;
    const photo = (await portrait.boundingBox())!;
    const copy = (await intro.locator(":scope > :first-child").boundingBox())!;
    const trail = (await crumbs.boundingBox())!;
    expect(trail.y + trail.height).toBeLessThanOrEqual(copy.y + 1);
    // In this portrait the chin is above the middle and the cut-out edges start at 83%.
    const covered = await image.evaluate(async (el: HTMLImageElement) => {
      await el.decode();
      const bounds = el.getBoundingClientRect();
      const scale = Math.max(bounds.width / el.naturalWidth, bounds.height / el.naturalHeight);
      return { width: el.naturalWidth * scale, height: el.naturalHeight * scale };
    });
    expect(photo.height / covered.height).toBeGreaterThan(0.5);
    expect(photo.height / covered.height).toBeLessThan(0.83);
    expect(photo.width / covered.width).toBeGreaterThan(0.26);
    // Nobody is cropped out of the team photo. The portrait starts right below it.
    expect(group.width / (group.height - 4)).toBeCloseTo(1024 / 576, 1);
    expect(photo.y).toBeCloseTo(group.y + group.height, 0);
    expect(photo.width).toBeCloseTo(group.width, 0);
    const positions = await cards.evaluateAll(nodes =>
      nodes.map(icon => Math.round(icon.getBoundingClientRect().top)));
    if (width < 768) {
      expect(group.y).toBeCloseTo(copy.y + copy.height, 0);
      expect(photo.width).toBe(width);
      expect(photo.height).toBeGreaterThanOrEqual(330);
      if (width <= 390) expect(photo.height).toBe(330);
      expect(new Set(positions).size).toBe(5);
    } else {
      expect(photo.x).toBeCloseTo(copy.x + copy.width, 0);
      expect(group.y).toBeCloseTo(copy.y, 0);
      expect(group.height + photo.height).toBeCloseTo(copy.height, 0);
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
