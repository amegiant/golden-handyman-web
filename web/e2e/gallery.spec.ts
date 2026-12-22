import { expect, test } from "@playwright/test";
import { portfolio } from "../src/content/portfolio";

const total = portfolio({ path: "/gallery/", kind: "gallery" }).length;

test("home photos keep their shape and lead to the service, and city project grids fit the viewport", async ({ page }, info) => {
  await page.goto("/");
  const photos = page.locator(".home-photos a");
  await expect(photos).toHaveCount(6);
  const shapes = await photos.locator("img").evaluateAll(items => items.map(el => {
    const { width, height, y } = el.getBoundingClientRect();
    return { y, height, error: Math.abs(width / height - Number(el.getAttribute("width")) / Number(el.getAttribute("height"))) };
  }));
  for (const { error } of shapes) expect(error).toBeLessThan(0.02);
  const rows = info.project.name === "390" ? [shapes] : [shapes.slice(0, 3), shapes.slice(3)];
  for (const row of rows) for (const photo of row) {
    expect(photo.y).toBeCloseTo(row[0]!.y, 0);
    expect(Math.abs(photo.height - row[0]!.height)).toBeLessThan(2);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await photos.first().click();
  await expect(page).toHaveURL("/services/handyman-repairs/laminate-lvp-installation/");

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
    await expect(more.getByRole("heading", { name: "Find your TV brand" })).toBeVisible();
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
  await page.getByRole("button", { name: "Gazebos & pergolas", exact: true }).click();
  await expect(tiles).toHaveCount(2);
  await page.locator(".work-filters summary").click();
  await page.getByRole("button", { name: "Projector screens", exact: true }).click();
  await expect(tiles).toHaveCount(1);
  await tile.click();
  await expect(dialog).toContainText("1 / 1");
  await expect(dialog.getByRole("button", { name: "Next photo" })).toBeHidden();
  await dialog.getByRole("button", { name: "Close photo" }).click();
  await expect(dialog).toBeHidden();
  await page.getByRole("button", { name: "All", exact: true }).click();
  await expect(tiles).toHaveCount(total);
});

test("playset photos open at full height and link back to their service", async ({ page }) => {
  await page.goto("/services/assembly-home-safety/playset-assembly/");
  const tiles = page.locator(".service-work .work-frame button");
  await expect(tiles).toHaveCount(2);
  await tiles.first().click();
  const viewer = page.getByRole("dialog", { name: "Project photos" });
  const image = viewer.locator("img");
  for (const name of ["wooden-swing-set-assembly", "backyard-climbing-wall"]) {
    await expect(image).toHaveAttribute("src", "/media/" + name + ".webp");
    expect(await image.evaluate(async el => {
      const img = el as HTMLImageElement;
      await img.decode();
      return img.naturalHeight > img.naturalWidth;
    })).toBe(true);
    await viewer.getByRole("button", { name: "Next photo" }).click();
  }
  await page.keyboard.press("Escape");
  await page.locator(".service-work-heading a").click();
  await expect(page).toHaveURL("/gallery/");
  await page.locator(".work-filters summary").click();
  await page.getByRole("button", { name: "Playsets", exact: true }).click();
  const captions = page.locator(".work-grid figcaption a:visible");
  await expect(captions).toHaveCount(2);
  await captions.last().click();
  await expect(page).toHaveURL("/services/assembly-home-safety/playset-assembly/");
});

test("a service without a matching project distinguishes the team from the gallery", async ({ page }) => {
  await page.goto("/services/assembly-home-safety/sunjoy-gazebo-assembly/");
  await expect(page.locator(".service-work h2")).toHaveText("Our team");
  await expect(page.locator(".service-work [data-service='Team']")).toHaveCount(1);
  await page.getByRole("link", { name: "All projects", exact: true }).click();
  await expect(page).toHaveURL("/gallery/");
});

test("additional service filters lead to the same project views on the matching page", async ({ page }) => {
  for (const [category, path] of [
    ["Fences", "/services/outdoor-repairs-installations/fence-repair/"],
    ["Mirrors", "/services/handyman-repairs/mirror-mounting/"],
  ] as const) {
    await page.goto("/gallery/");
    await page.locator(".work-filters summary").click();
    await page.getByRole("button", { name: category, exact: true }).click();
    const views = page.locator(".work-frame:visible");
    await expect(views).toHaveCount(2);
    const sources = await views.evaluateAll(items => items.map(el => el.getAttribute("data-full")));
    await page.locator(".work-grid figcaption a:visible").first().click();
    await expect(page).toHaveURL(path);
    const serviceViews = page.locator(".service-work .work-frame");
    await expect(serviceViews).toHaveCount(2);
    expect(await serviceViews.evaluateAll(items => items.map(el => el.getAttribute("data-full")))).toEqual(sources);
    await serviceViews.last().locator("button").click();
    const viewer = page.getByRole("dialog", { name: "Project photos" });
    await expect(viewer).toContainText("2 / 2");
    await expect(viewer.locator("img")).toHaveAttribute("src", sources[1]!);
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
  }
});
