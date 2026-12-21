import { expect, test } from "@playwright/test";
import { business } from "../src/config/business";
import { locationGuides } from "../src/content/service-layout";
import { paths } from "../src/content/pages";

test("local service choices and profile links are visible without opening the notes", async ({ page }) => {
  test.setTimeout(90_000);
  for (const path of paths.filter(path => locationGuides(path).length)) {
    await page.goto(path);
    const tip = page.locator(".service-tip");
    if (path.startsWith("/services/service-areas/")) {
      await expect(tip).toBeVisible();
      await expect(tip.locator("h2[id]")).toHaveCount(1);
      await expect(tip.locator("p")).not.toBeEmpty();
    } else {
      await expect(tip).toHaveCount(0);
    }
    const guides = page.locator(".service-location-guides a");
    await expect(guides).toHaveCount(locationGuides(path).length);
    for (const { href, label } of locationGuides(path)) {
      const entry = page.locator('.service-location-guides a[href="' + href + '"]');
      await expect(entry).toBeVisible();
      await expect(entry).toHaveText(label);
    }
    await expect(page.locator(".service-reviews .review-profile")).toHaveAttribute("href", business.googleMaps);
    await expect(page.locator(".service-reviews .review-profile")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(1);
  }
});

test("gallery captions lead to the relevant service and leave zoom controls intact", async ({ page }) => {
  await page.goto("/gallery/");
  const captions = page.locator(".work-grid figcaption a");
  const targets = await captions.evaluateAll(links => links.map(a => a.getAttribute("href")));
  expect(new Set(targets).size).toBe(32);
  await expect(page.locator('figure[data-service="Playsets"] figcaption a')).toHaveCount(2);
  await expect(page.locator('figure[data-service="Playsets"] figcaption a').first()).toHaveAttribute("href", "/services/assembly-home-safety/playset-assembly/");
  await expect(page.locator('figure[data-service="Projector screens"] figcaption a')).toHaveAttribute("href", "/services/tv-entertainment-setup/");
  await expect(page.locator('figure[data-service="Gazebos & pergolas"] figcaption a').first()).toHaveAttribute("href", "/services/assembly-home-safety/gazebo-pergola-assembly/");
  await expect(page.locator('figure[data-service="TV mounting"] figcaption a').first()).toHaveAttribute("href", "/tv-mounting-in-the-denver-area/");
  await expect(page.locator(".work-frame a")).toHaveCount(0);
  const first = captions.first();
  const target = await first.getAttribute("href");
  await first.click();
  await expect(page).toHaveURL(target!);
});
