import { expect, test } from "@playwright/test";
import { pages } from "./pages";

for (const { name, url, heading } of pages) {
  test(`capture ${name}`, async ({ page, baseURL }, info) => {
    await page.route("**/*", route => new URL(route.request().url()).origin === baseURL
      ? route.continue() : route.abort());
    await page.goto(url, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: `docs/screenshots/${name}-${info.project.name}.png`,
      animations: "disabled",
      mask: [page.locator("[data-private]")],
      maskColor: "#e9eae7",
    });
  });
}
