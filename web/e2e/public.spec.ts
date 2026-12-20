import { expect, test } from "@playwright/test";
import { pages } from "./pages";
import { business } from "../src/config/business";

for (const { name, url, heading } of pages) {
  test.describe(`${name} without JavaScript`, () => {
    test.use({ javaScriptEnabled: false });

    test("renders server content, a working phone link and a responsive layout", async ({ page }) => {
      const response = await page.goto(url);
      expect(response?.status()).toBe(200);
      expect(response?.headers()["x-robots-tag"]).toBe("noindex");
      expect(new URL(page.url()).pathname).toBe(url);
      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toBeVisible();
      await expect(h1).toHaveText(heading);
      const phone = page.getByRole("main").getByRole("link", { name: /call now/i }).first();
      await expect(phone).toHaveAttribute("href", business.tel);
      await expect(phone).toContainText(business.phone);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  });

  test(`${name} loads locally without third-party requests or browser errors`, async ({ page, baseURL }) => {
    const errors: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => {
      const request = new URL(route.request().url());
      if (request.origin === baseURL) return route.continue();
      errors.push(request.hostname);
      return route.abort();
    });
    await page.goto(url, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
    expect(await page.evaluate(async () => {
      await document.fonts.ready;
      return Array.from(document.fonts).some(f => f.family.includes("Poppins") && f.status === "loaded");
    })).toBe(true);
    expect(errors).toEqual([]);
  });
}
