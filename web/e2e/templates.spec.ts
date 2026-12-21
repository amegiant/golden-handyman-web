import { test, expect } from "@playwright/test";
import { getPage } from "../src/content/pages";
import { templatePaths } from "./template-paths";
import { business } from "../src/config/business";
import { usesServiceLayout } from "../src/content/types";
import { portfolio, team } from "../src/content/portfolio";

test.use({ javaScriptEnabled: false });

for (const path of templatePaths) {
  const source = getPage(path)!;
  test(`serves ${source.kind} as readable HTML at ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(source.title);
    const main = page.locator("main");
    await expect(main.locator("[data-template]")).toHaveAttribute("data-template", source.kind);
    await expect(main.locator("h1")).toHaveText(source.heading);
    const schema = JSON.parse((await main.locator('script[type="application/ld+json"]').textContent())!);
    expect(schema["@context"]).toBe("https://schema.org");
    const pictures = main.locator("img");
    if (usesServiceLayout(source.kind) || source.kind === "gallery") {
      const examples = portfolio(source);
      const work = main.locator(".work-grid img");
      await expect(work).toHaveCount(examples.length || 1);
      await expect(work.first()).toHaveAttribute("src", examples[0]?.src ?? team.src);
      await expect.poll(() => work.first().evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    } else if (source.images.length) {
      await expect(pictures).toHaveCount(source.images.length);
      await expect.poll(() => pictures.first().evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test("provides a real 404 response, service search and a phone link", async ({ page }) => {
  expect((await page.goto("/does-not-exist/"))?.status()).toBe(404);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  await expect(main.getByRole("link", { name: /call now/i })).toHaveAttribute("href", business.tel);
  await main.getByRole("searchbox").fill("disposal");
  await main.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("main").getByText("Garbage Disposal Installation", { exact: true })).toBeVisible();
});

test("the test form cannot send details with scripting disabled", async ({ page }) => {
  await page.goto("/contact/");
  const form = page.getByRole("form", { name: "Request an estimate" });
  await expect(form).toHaveAttribute("method", "dialog");
  await expect(form.getByRole("button", { name: "Request an estimate" })).toBeDisabled();
  const requests: string[] = [];
  page.on("request", request => {
    if (request.isNavigationRequest() || request.method() !== "GET") requests.push(request.method());
  });
  await form.getByLabel("Email address").fill("test@example.invalid");
  await form.getByLabel("ZIP code").fill("00000");
  await form.getByLabel("How should we reply?").selectOption({ label: "Email" });
  await form.getByLabel("Project details").fill("Test only");
  await form.getByLabel("Email address").press("Enter");
  await expect(form.getByLabel("Project details")).toHaveValue("Test only");
  expect(requests).toEqual([]);
});
