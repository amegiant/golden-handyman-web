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

  test("drags in both directions and resumes after release or interruption", async ({ page }) => {
    await page.goto("/");
    const rail = page.locator("#commercial-locations");
    await rail.evaluate(node => node.scrollIntoView({ block: "center" }));
    await expect(rail).toHaveAttribute("data-swipe", "ready");
    const { x, y, width, height } = (await rail.boundingBox())!;
    const item = rail.locator("li").nth(3);
    const left = () => item.evaluate(node => node.getBoundingClientRect().left);
    const mid = x + width / 2;
    const top = y + height / 2;
    for (const direction of [-1, 1]) {
      await page.mouse.move(mid, top);
      await page.mouse.down();
      await page.mouse.move(mid + 10 * direction, top);
      await expect(rail).toHaveAttribute("data-swipe", "dragging");
      const before = await left();
      await page.mouse.move(mid + 110 * direction, top, { steps: 6 });
      await expect.poll(async () => Math.abs(await left() - before - 100 * direction)).toBeLessThan(3);
      if (direction > 0) await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
      await expect(rail).toHaveAttribute("data-swipe", direction > 0 ? "ready" : "dragging");
      await page.mouse.up();
      await expect(rail).toHaveAttribute("data-swipe", "ready");
      const released = await left();
      await expect.poll(left).toBeLessThan(released - 5);
    }
    await expect(rail.locator("img")).toHaveCount(sequence.length);
  });

  test("allows a horizontal touch swipe without trapping vertical scroll", async ({ page, browserName }, info) => {
    test.skip(info.project.name !== "390" || browserName !== "chromium", "Chromium touch input");
    await page.goto("/");
    const rail = page.locator("#commercial-locations");
    await rail.evaluate(node => node.scrollIntoView({ block: "center" }));
    await expect(rail).toHaveAttribute("data-swipe", "ready");
    const { x, y, width, height } = (await rail.boundingBox())!;
    const cdp = await page.context().newCDPSession(page);
    async function swipe(dx: number, dy: number) {
      const point = (fraction: number) => [{ x: x + width * .75 + dx * fraction, y: y + height / 2 + dy * fraction }];
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: point(0) });
      for (const fraction of [.12, .33, .6, .85, 1]) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: point(fraction) });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }
    const item = rail.locator("li").nth(4);
    const left = () => item.evaluate(node => node.getBoundingClientRect().left);
    const scroll = () => page.evaluate(() => window.scrollY);
    const oldY = await scroll();
    const oldX = await left();
    await swipe(-139, 2);
    await expect.poll(left).toBeLessThan(oldX - 110);
    await expect(rail).toHaveAttribute("data-swipe", "ready");
    expect(Math.abs(await scroll() - oldY)).toBeLessThan(4);
    const released = await left();
    await expect.poll(left).toBeLessThan(released - 5);
    await swipe(2, -135);
    await expect.poll(scroll).toBeGreaterThan(oldY + 30);
    await cdp.detach();
  });

  test("only consumes horizontal wheel input and leaves keyboard scrolling native", async ({ page }) => {
    await page.goto("/");
    const rail = page.locator("#commercial-locations");
    await rail.evaluate(node => node.scrollIntoView({ block: "center" }));
    await expect(rail).toHaveAttribute("data-swipe", "ready");
    const result = await rail.evaluate(node => {
      const item = node.children[4]!;
      const x = () => item.getBoundingClientRect().left;
      const input = (deltaX: number, deltaY: number, ctrlKey = false) =>
        node.dispatchEvent(new WheelEvent("wheel", { cancelable: true, deltaX, deltaY, ctrlKey }));
      const start = x();
      const horizontal = input(96, 1);
      return { horizontal, vertical: input(1, 96), zoom: input(96, 0, true), moved: start - x() };
    });
    expect(result.horizontal).toBe(false);
    expect(result.vertical && result.zoom).toBe(true);
    expect(result.moved).toBeCloseTo(96, 0);
    await rail.focus();
    await rail.press("ArrowRight");
    await expect.poll(() => rail.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
    await rail.press("Tab");
    await expect(rail.locator("li").first()).toHaveCSS("animation-play-state", "running");
  });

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
  await expect(rail).toHaveCSS("touch-action", "auto");
  await expect(rail).toHaveCSS("overflow-x", "auto");
  await rail.focus();
  await rail.press("ArrowRight");
  await expect.poll(() => rail.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  await rail.evaluate(el => { el.scrollLeft = el.scrollWidth; });
  await expect(rail.locator("img").last()).toBeInViewport();
  await expect.poll(() => rail.locator("img").evaluateAll(images =>
    images.filter(img => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0).length
  )).toBe(sequence.length);
});
