import { expect, test } from "@playwright/test";
import { lightingPath } from "../scripts/pricing-change";
import { mentionsTimeRate } from "../src/lib/price-policy";
import { paths } from "../src/content/pages";

test("uses a real request form instead of a calculator, including without JavaScript", async ({ browser, baseURL, viewport }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport });
  try {
    const page = await context.newPage();
    const tvPages = paths.filter(path => path.startsWith("/tv-mounting-in-the-denver-area/"));
    expect(tvPages).toHaveLength(6);
    for (const path of [lightingPath, ...tvPages]) {
      await page.goto(path);
      await expect(page.locator("main h1")).toHaveCount(1);
      await expect(page.locator("#gh-tv-planner, #gh-lights-planner, [data-light-estimate], .project-fields")).toHaveCount(0);
      await expect(page.locator("#request-estimate form[data-intent=estimate]")).toHaveCount(1);
      await expect(page.getByLabel("Photos (up to 5)")).toHaveAttribute("multiple");
      const text = await page.locator("main").textContent() ?? "";
      expect(mentionsTimeRate(text)).toBe(false);
      expect(text).not.toMatch(/calculator|build your (?:TV setup|lighting estimate)|use this setup|anything else\?|does not accept photo|itemized pric/i);
      expect(await page.locator('meta[name="description"]').getAttribute("content")).not.toMatch(/calc|itemized pric/i);
      if (path === lightingPath) {
        expect(text).toContain("$3.50 per linear foot");
        expect(text).toContain("$4.50 per linear foot");
      } else {
        const cost = page.locator(".service-faq details").filter({ hasText: /how much .*cost/i });
        await expect(cost).toHaveCount(1);
        await cost.locator("summary").click();
        await expect(cost.locator("p")).toContainText("$138 per order");
      }
    }
  } finally { await context.close(); }
});
