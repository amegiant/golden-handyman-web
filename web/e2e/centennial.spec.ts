import { expect, test } from "@playwright/test";
import { paths } from "../src/content/pages";
import { business } from "../src/config/business";

const city = "/services/service-areas/centennial/";

test("Centennial directory works by keyboard and links to the local services", async ({ page }) => {
  await page.goto(city);
  const directory = page.locator("#centennial-services");
  const group = directory.locator("details").first();
  const service = group.locator("a").first();
  await expect(service).toBeHidden();
  await group.locator("summary").press("Enter");
  await expect(service).toBeVisible();
  await expect(directory.locator('a[href^="/"]')).not.toHaveCount(0);
  await page.locator(`.gh-prose a[href="${city}vanity-installation/"]`).click();
  await expect(page).toHaveURL(city + "vanity-installation/");
});

test("each Centennial page has one estimate with photos at the local destination", async ({ page }) => {
  test.setTimeout(90_000);
  for (const path of paths.filter(path => path.startsWith(city))) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.locator('head link[rel="canonical"]')).toHaveAttribute("href", business.origin + path);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("#request-estimate")).toHaveCount(1);
    await expect(page.locator('#request-estimate form[data-intent="estimate"] input[type="file"]')).toHaveCount(1);
    await expect(page.locator('.gh-actions a.gh-request:not([href="#request-estimate"])')).toHaveCount(0);
    await page.locator(".gh-actions .gh-request").first().click();
    await expect(page).toHaveURL(path + "#request-estimate");
    await expect(page.locator("#request-estimate")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(1);
  }
});
