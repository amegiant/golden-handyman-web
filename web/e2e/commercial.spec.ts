import { expect, test } from "@playwright/test";

const sequence = ["FedEx Express", "Burlington", "Forever 21", "Family Dollar", "Pottery Barn Kids",
  "Save A Lot", "The Home Depot", "Walmart", "West Elm", "Christian Louboutin", "Best Buy", "AT&T", "Pandora", "Dollar Tree"];

test("serves one labeled copy of each logo, without caption or player controls", async ({ page }) => {
  const response = await page.goto("/");
  const html = await response!.text();
  expect(html.match(/class="tg-commercial__logo"/g)).toHaveLength(sequence.length);
  expect(html).not.toContain("Logos identify work locations");
  const section = page.locator(".tg-commercial");
  await expect(section.locator(".tg-commercial__title")).toBeVisible();
  await expect(section.locator("button, .tg-commercial__controls, .tg-commercial__note")).toHaveCount(0);
  expect(await section.locator("img").evaluateAll(images => images.map(image => image.getAttribute("alt")))).toEqual(sequence);
});

test.describe("automatic logo strip", () => {
  test.use({ reducedMotion: "no-preference" });

  test("moves continuously under the pointer, with a seamless wrap and no extra images", async ({ page }) => {
    await page.goto("/");
    const rail = page.locator(".tg-commercial__list");
    await rail.evaluate(el => el.scrollIntoView({ block: "center" }));
    await rail.hover();
    const item = rail.locator("li").first();
    const x = await item.evaluate(el => el.getBoundingClientRect().x);
    await expect.poll(() => item.evaluate(el => el.getBoundingClientRect().x)).toBeLessThan(x - 5);
    for (const width of page.viewportSize()!.width === 390 ? [320, 390, 430] : [768, 820, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      const result = await rail.evaluate(node => {
        const list = [...node.querySelectorAll("li")];
        const effects = node.getAnimations({ subtree: true })
          .filter(effect => effect instanceof CSSAnimation && effect.animationName === "commercial-loop");
        const total = effects.length;
        const duration = Number(effects[0]!.effect!.getTiming().duration);
        const looping = effects.every(a => a.effect!.getTiming().iterations === Infinity);
        const frame = node.getBoundingClientRect();
        const cell = list[0]!.getBoundingClientRect().width;
        // Sample both sides of every seam, including a second complete lap.
        let error = 0;
        for (let step = 1; step <= total * 2; step++) {
          for (const offset of [-3, 0, 3]) {
            const time = step * duration / total + offset;
            for (const motion of effects) {
              motion.pause();
              motion.currentTime = time;
            }
            for (const [index, item] of list.entries()) {
              const pos = item.getBoundingClientRect().left - frame.left;
              const expected = (index - time * total / duration) * cell;
              const gap = Math.abs(pos - expected) % (total * cell);
              error = Math.max(error, Math.min(gap, total * cell - gap));
            }
          }
        }
        return { error, looping, total, duration, columns: Math.round(frame.width / cell), width: document.documentElement.scrollWidth };
      });
      expect(result.total).toBe(14);
      expect(result.looping).toBe(true);
      expect(result.duration).toBeGreaterThan(30000);
      expect(result.error).toBeLessThan(1);
      expect(result.width).toBe(width);
      expect(result.columns).toBe(width < 400 ? 3 : width < 620 ? 4 : width < 800 ? 6 : width < 1000 ? 7 : 8);
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(rail.locator("img")).toHaveCount(sequence.length);
    await expect.poll(() => rail.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  });

  test.describe("without JavaScript", () => {
    test.use({ javaScriptEnabled: false });
    test("starts immediately using CSS alone", async ({ page }) => {
      await page.goto("/");
      const rail = page.locator(".tg-commercial__list");
      await rail.evaluate(el => el.scrollIntoView({ block: "center" }));
      const item = rail.locator("li").first();
      await expect(item).toHaveCSS("animation-iteration-count", "infinite");
      const x = await item.evaluate(el => el.getBoundingClientRect().x);
      await expect.poll(() => item.evaluate(el => el.getBoundingClientRect().x)).toBeLessThan(x - 5);
    });
  });
});

test("reduced motion keeps all marks available by keyboard without a play button", async ({ page }) => {
  await page.goto("/");
  const rail = page.locator(".tg-commercial__list");
  await rail.focus();
  await rail.press("ArrowRight");
  await expect.poll(() => rail.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await rail.evaluate(el => { el.scrollLeft = el.scrollWidth; });
  await expect(rail.locator("img").last()).toBeInViewport();
  await expect.poll(() => rail.locator("img").evaluateAll(images =>
    images.filter(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0).length
  )).toBe(sequence.length);
});
