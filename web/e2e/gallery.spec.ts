import { expect, test } from "@playwright/test";

test("the portfolio restores the original squares, spacing, hero and breakpoints", async ({ page }) => {
  await page.goto("/gallery/");
  const images = page.locator(".e-gallery-item img");
  await expect(images).toHaveCount(12);
  await expect(page.locator("#gh-project-microwave img")).toHaveAttribute("alt", /microwave/i);
  const sizes = page.viewportSize()!.width < 768 ? [320, 390, 767] : [768, 820, 1024, 1025, 1440];
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const hero = page.locator(".gh-gallery-intro");
    await expect(hero.locator("h2")).toHaveCSS("font-size", width < 768 ? "25px" : "38px");
    const grid = await images.evaluateAll(items => items.map(el => el.getBoundingClientRect().toJSON()));
    const columns = width < 768 ? 1 : width <= 1024 ? 2 : 4;
    const gap = width <= 1024 ? 10 : 25;
    expect(grid.filter(m => m.y === grid[0].y).length).toBe(columns);
    const top = (await hero.boundingBox())!;
    expect(grid[0].y - top.y - top.height).toBeCloseTo(34, 0);
    expect(grid[columns].y - grid[0].y - grid[0].height).toBeCloseTo(gap, 0);
    for (const image of grid) {
      expect(image.width).toBeCloseTo(image.height, 0);
      expect(image.width).toBeCloseTo((Math.min(1140, width) - (columns - 1) * gap) / columns, 0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("opens the full project with arrows and restores focus on Escape", async ({ page }) => {
  await page.goto("/gallery/");
  const tile = page.locator(".e-gallery-item").first();
  await expect(tile).toHaveAttribute("aria-haspopup", "dialog");
  await tile.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Project photos" });
  await expect(dialog).toBeVisible();
  await dialog.locator("img").evaluate(img => (img as HTMLImageElement).decode());
  await expect(dialog.locator("img")).toHaveAttribute("src", (await tile.getAttribute("href"))!);
  await page.keyboard.press("ArrowLeft");
  await expect(dialog).toContainText("12 / 12");
  await dialog.getByRole("button", { name: "Next photo" }).click();
  await expect(dialog).toContainText("1 / 12");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(tile).toBeFocused();
  await tile.click();
  await dialog.getByRole("button", { name: "Close photo" }).click();
  await expect(dialog).toBeHidden();
});
