import { test, expect } from "@playwright/test";
import { business } from "../src/config/business";
import { pages } from "./pages";

test("mobile city navigation keeps the active panel above the page", async ({ page }, info) => {
  test.skip(info.project.name !== "390", "Touch navigation");
  for (const path of ["/handyman-denver/", "/services/service-areas/centennial/"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    const menu = page.locator(".menu-toggle > summary");
    const services = page.locator(".services-toggle > summary");
    const search = page.locator(".service-search > summary");
    const input = page.locator("#service-query");
    const initial = await page.locator("main h1").first().boundingBox();
    await menu.tap();
    await services.tap();
    await expect(page.locator(".service-menu summary").first()).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(services).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await search.tap();
    await expect(input).toBeFocused();
    await input.fill("door");
    await expect(page.locator(".search-list a").first()).toBeInViewport();
    await expect(services).toBeHidden();
    await page.keyboard.press("Escape");
    await expect(search).toBeFocused();
    await expect(input).toBeHidden();
    expect(await page.locator("main h1").first().boundingBox()).toEqual(initial);
  }
});

test.describe("native site navigation", () => {
  test.use({ javaScriptEnabled: false });

  test("opens nested service links with the keyboard", async ({ page, isMobile }, info) => {
    await page.goto("/");
    if (isMobile || info.project.name === "390") {
      await page.locator(".menu-toggle > summary").press("Enter");
    }
    await page.locator(".services-toggle > summary").press("Enter");
    await page.locator(".service-menu summary", { hasText: "Plumbing Fixtures" }).press("Enter");
    const service = page.getByRole("link", { name: "Garbage Disposal Installation", exact: true });
    await expect(service).toBeVisible();
    await service.press("Enter");
    await expect(page).toHaveURL(pages[1].url);
    await expect(page.locator("main h1")).toHaveText(pages[1].heading);
  });

  test("submits a local GET search and follows a result", async ({ page }) => {
    await page.goto("/");
    await page.locator(".service-search > summary").click();
    await page.locator("#service-query").fill("garbage disposal");
    await page.locator("#service-query").press("Enter");
    await expect(page.locator("main h1")).toHaveText("Search services");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await page.locator("main").getByRole("link", { name: "Garbage Disposal Installation" }).click();
    await expect(page).toHaveURL(pages[1].url);
  });
});

test("provides live suggestions, an empty state, Escape and outside dismissal", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const trigger = page.locator(".service-search > summary");
  await trigger.press("Enter");
  const input = page.locator("#service-query");
  await expect(input).toBeFocused();
  await input.fill("nosuchitem");
  await expect(page.locator("#search-status")).toContainText("No matching");
  await input.fill("disposal");
  await expect(page.locator(".search-list a").first()).toHaveAttribute("href", pages[1].url);
  await input.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(input).toBeHidden();
  await trigger.click();
  await expect(input).toBeVisible();
  await page.locator("main").click({ position: { x: 4, y: 32 } });
  await expect(input).toBeHidden();
});

test("keeps the original logo and business information on both pages", async ({ page }, info) => {
  for (const { url } of pages) {
    await page.goto(url);
    const footer = page.getByRole("contentinfo");
    const logo = "cropped-Tim_golden_Hands_logo-05-150x150.png";
    await expect(page.locator("header img")).toHaveAttribute("src", "/wp-content/uploads/2025/01/" + logo);
    await expect(page.locator("footer img")).toHaveAttribute("src", "/wp-content/uploads/2025/01/" + logo);
    expect(await page.locator("header img").evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(150);
    await expect(footer.getByRole("link", { name: business.phone })).toHaveAttribute("href", business.tel);
    await expect(footer.getByRole("link", { name: business.email })).toHaveAttribute("href", "mailto:" + business.email);
    await expect(footer).toContainText(business.hours.open);
    await expect(footer).toContainText(business.address.street);
    await expect(page.getByRole("banner")).toHaveCSS("height", info.project.name === "390" ? "79px" : "97px");
  }
});
