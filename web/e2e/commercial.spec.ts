import { expect, test, type Page } from "@playwright/test";

const sequence = ["FedEx Express", "Burlington", "Forever 21", "Family Dollar", "Pottery Barn Kids",
  "Save A Lot", "The Home Depot", "Walmart", "West Elm", "Christian Louboutin", "Best Buy", "AT&T", "Pandora", "Dollar Tree"];

async function visibleNames(page: Page) {
  return page.locator(".tg-commercial__list").evaluate(rail => {
    const frame = rail.getBoundingClientRect();
    return [...rail.querySelectorAll("img")].map(img => ({ name: img.alt, ...img.getBoundingClientRect().toJSON() }))
      .filter(item => item.left >= frame.left - 1 && item.right <= frame.right + 1)
      .sort((a, b) => a.left - b.left).map(item => item.name as string);
  });
}

test("keeps fourteen original images and their disclaimer in the first response", async ({ page }) => {
  const response = await page.goto("/");
  expect((await response!.text()).match(/class="tg-commercial__logo"/g)).toHaveLength(14);
  const row = page.locator(".tg-commercial__list");
  await row.evaluate(rail => rail.scrollIntoView({ block: "center" }));
  await expect(page.locator(".tg-commercial__note")).toHaveText(
    "Logos identify work locations. No corporate affiliation or endorsement is implied.");
  expect(await row.locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt")))).toEqual(sequence);
  await expect(page.getByRole("button", { name: "Start logo rotation" })).toBeVisible();
  const count = page.viewportSize()!.width === 390 ? 3 : 8;
  await expect.poll(() => visibleNames(page)).toEqual(sequence.slice(0, count));
  const next = page.getByRole("button", { name: "Next logos" });
  await page.getByRole("button", { name: "Previous logos" }).click();
  await expect.poll(() => visibleNames(page)).toEqual([sequence.at(-1), ...sequence.slice(0, count - 1)]);
  await next.focus();
  await next.press("Enter");
  await expect.poll(() => visibleNames(page)).toEqual(sequence.slice(0, count));
  await next.press("Space");
  await expect.poll(() => visibleNames(page)).toEqual(sequence.slice(1, count + 1));
  for (let i = 2; i <= sequence.length; i++) {
    await next.press("Enter");
    expect(await visibleNames(page)).toEqual(sequence.concat(sequence).slice(i, i + count));
  }
  await expect.poll(() => row.locator("img").evaluateAll(images =>
    images.filter(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0).length
  )).toBe(14);
  expect(await row.evaluate(rail => rail.getAnimations({ subtree: true }).length)).toBe(0);
  expect(await row.evaluate(rail => rail.scrollWidth > rail.clientWidth &&
    document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("shows the complete list with native horizontal scrolling and no inactive buttons", async ({ page }) => {
    await page.goto("/");
    const row = page.locator(".tg-commercial__list");
    await expect(row.locator("img")).toHaveCount(14);
    await expect(page.locator(".tg-commercial__controls button")).toHaveCount(0);
    await row.hover();
    await row.focus();
    await row.press("ArrowRight");
    // With JavaScript disabled, observe the native scroll position until the keyboard animation
    // settles. A wheel event sent mid-animation may be discarded on a touch viewport.
    let previous = 0;
    await expect.poll(async () => {
      const left = await row.evaluate(el => el.scrollLeft);
      const settled = left > 0 && left === previous;
      previous = left;
      return settled;
    }).toBe(true);
    await page.mouse.wheel(3000, 0);
    await expect.poll(async () => (await visibleNames(page)).at(-1)).toBe(sequence.at(-1));
  });
});

test("rotates one location at a time while visible and lets a visitor stop the motion", async ({ page }) => {
  test.setTimeout(60_000);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.mouse.move(1, 1);
  const rail = page.locator(".tg-commercial__list");
  const pause = page.getByRole("button", { name: "Pause logo rotation" });
  const play = page.getByRole("button", { name: "Start logo rotation" });
  await expect(pause).toHaveCount(1);
  await rail.evaluate(el => el.scrollIntoView({ block: "center" }));
  await expect.poll(async () => (await visibleNames(page))[0], { timeout: 12_000 }).toBe(sequence[1]);
  await pause.click();
  await expect(play).toBeVisible();
  const stopped = await visibleNames(page);
  await page.clock.install();
  await page.clock.fastForward(8000);
  expect(await visibleNames(page)).toEqual(stopped);
  await play.click();
  await expect(pause).toBeVisible();
  await rail.focus();
  await expect(play).toBeVisible();
  await rail.press("ArrowRight");
  await expect.poll(() => rail.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await expect(rail.locator("img")).toHaveCount(14);
});

test("uses color on pointer hover and stops rotating when motion preference changes", async ({ page }, info) => {
  test.skip(info.project.name !== "1440", "Pointer behavior is covered on desktop.");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const first = page.locator(".tg-commercial__list img").first();
  await first.hover();
  await expect(first).toHaveCSS("filter", "grayscale(0)");
  await page.clock.install();
  await page.clock.fastForward(7000);
  expect((await visibleNames(page))[0]).toBe(sequence[0]);
  await page.mouse.move(1, 1);
  await expect(first).toHaveCSS("filter", "grayscale(1)");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Start logo rotation" })).toBeVisible();
});
