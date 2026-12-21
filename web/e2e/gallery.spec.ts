import { expect, test } from "@playwright/test";
import { portfolio } from "../src/content/portfolio";

const total = portfolio({ path: "/gallery/", kind: "gallery" }).length;

test("home examples open in place and city project grids fit the mobile viewport", async ({ page }) => {
  await page.goto("/");
  const examples = page.locator(".gh-project-grid .inline-project button");
  await expect(examples).toHaveCount(3);
  await examples.first().click();
  const viewer = page.getByRole("dialog", { name: "Project photos" });
  await expect(viewer).toContainText("1 / 3");
  await viewer.getByRole("button", { name: "Next photo" }).click();
  await expect(viewer).toContainText("2 / 3");
  await page.keyboard.press("Escape");
  await expect(examples.first()).toBeFocused();
  await expect(page).toHaveURL("/");

  await page.goto("/handyman-denver/");
  const grid = page.locator(".city-projects").first();
  await expect(grid).toBeVisible();
  expect(await grid.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.locator(".city-actions .gh-request").first().click();
  await expect(page.locator("#request-estimate h2")).toBeInViewport();
});

test("project photos, captions, FAQs and additional copy work without JavaScript", async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, javaScriptEnabled: false });
  try {
    await page.goto("/tv-mounting-in-the-denver-area/");
    await expect(page.locator(".work-grid img")).toHaveCount(4);
    await expect(page.locator(".work-grid figcaption")).toHaveCount(4);
    await expect(page.locator(".service-faq details[open]")).toHaveCount(0);
    const first = page.locator(".service-faq details").first();
    await first.locator("summary").click();
    await expect(first.locator("p")).toBeVisible();
    const more = page.locator(".service-more");
    await more.locator("summary").click();
    await expect(more.getByRole("heading", { name: /TV model and mount compatibility/ })).toBeVisible();
    await page.goto("/gallery/");
    await expect(page.locator(".work-grid figcaption:visible")).toHaveCount(total);
    await expect(page.locator(".work-filters")).toBeHidden();
    await expect(page.locator(".work-frame button")).toHaveCount(0);
  } finally {
    await page.close();
  }
});

test("the portfolio has a single visible title, captions, filters and 4:3 thumbnails", async ({ page }) => {
  await page.goto("/gallery/");
  const images = page.locator(".work-grid img");
  await expect(page.locator("main h1")).toHaveText("Our Gallery");
  await expect(images).toHaveCount(total);
  const thumbnail = await images.first().evaluate(async el => {
    const img = el as HTMLImageElement;
    await img.decode();
    return new URL(img.currentSrc).pathname;
  });
  expect(thumbnail).toMatch(/^\/enhance\/image-[a-f0-9]+\.webp$/);
  await expect(page.locator(".work-grid source[sizes]")).toHaveCount(total);
  await expect(page.locator(".work-frame").first()).toHaveAttribute("data-full", /^\/media\/.+\.webp$/);
  await expect(page.locator(".work-grid figcaption")).toHaveCount(total);
  await expect(page.locator("#gh-project-microwave img")).toHaveAttribute("alt", /microwave/i);
  await expect(page.getByRole("link", { name: "Want this done? Request an estimate" })).toHaveAttribute("href", "/contact/#gh-request-section");
  const sizes = page.viewportSize()!.width < 768 ? [320, 375, 390, 767] : [768, 820, 1024, 1081, 1440];
  for (const width of sizes) {
    await page.setViewportSize({ width, height: 844 });
    await page.evaluate(() => document.fonts.ready);
    const grid = await images.evaluateAll(items => items.map(el => el.getBoundingClientRect().toJSON()));
    const columns = width < 768 ? 2 : width <= 1080 ? 3 : 4;
    expect(grid.filter(m => m.y === grid[0].y).length).toBe(columns);
    for (const image of grid) expect(image.width).toBeCloseTo(image.height * 4 / 3, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("filtered keyboard and touch navigation stays inside the selected service", async ({ page }) => {
  await page.goto("/gallery/");
  const tiles = page.locator(".work-frame button:visible");
  await expect(tiles).toHaveCount(total);
  const tile = tiles.first();
  await expect(tile).toHaveAttribute("aria-haspopup", "dialog");
  const filter = page.getByRole("button", { name: "TV mounting", exact: true });
  await filter.click();
  await expect(filter).toHaveAttribute("aria-pressed", "true");
  await expect(tiles).toHaveCount(4);
  await tile.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Project photos" });
  await expect(dialog).toBeVisible();
  const photo = dialog.locator("img");
  await photo.evaluate(img => (img as HTMLImageElement).decode());
  await expect(photo).toHaveAttribute("src", (await page.locator(".work-frame:visible").first().getAttribute("data-full"))!);
  await page.keyboard.press("ArrowLeft");
  await expect(dialog).toContainText("4 / 4");
  await dialog.getByRole("button", { name: "Next photo" }).click();
  await expect(dialog).toContainText("1 / 4");
  await photo.evaluate(img => {
    const finger = (clientX: number) => new Touch({ identifier: 1, target: img, clientX, clientY: 90 });
    img.dispatchEvent(new TouchEvent("touchstart", { touches: [finger(220)] }));
    img.dispatchEvent(new TouchEvent("touchend", { changedTouches: [finger(30)] }));
  });
  await expect(dialog).toContainText("2 / 4");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(tile).toBeFocused();
  await page.getByRole("button", { name: "Pergolas", exact: true }).click();
  await tile.click();
  await expect(dialog).toContainText("1 / 1");
  await expect(dialog.getByRole("button", { name: "Next photo" })).toBeHidden();
  await dialog.getByRole("button", { name: "Close photo" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(tiles).toHaveCount(total);
});
