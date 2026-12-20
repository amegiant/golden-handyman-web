import { test, expect } from "@playwright/test";
import { paths, getPage } from "../src/content/pages";
import { business } from "../src/config/business";

test.use({ javaScriptEnabled: false });

for (const path of paths) {
  const source = getPage(path)!;
  test(`serves ${source.kind} as readable HTML at ${path}`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(source.title);
    const main = page.locator("main");
    await expect(main.locator("[data-template]")).toHaveAttribute("data-template", source.kind);
    const heading = ["about", "gallery"].includes(source.kind) ? "h2" : "h1";
    await expect(main.locator(heading).first()).toHaveText(source.heading);
    await expect(main).toContainText(source.lead);
    for (const section of source.sections) await expect(main).toContainText(section.text);
    const schema = JSON.parse((await main.locator('script[type="application/ld+json"]').textContent())!);
    expect(schema["@context"]).toBe("https://schema.org");
    if (source.faq.length) {
      const details = main.locator("#faq details");
      await expect(details).toHaveCount(source.faq.length);
      await details.first().locator("summary").press("Enter");
      await expect(details.first().locator("p")).toBeVisible();
      await expect(details.locator("p")).toHaveText(source.faq.map(item => item.answer));
    }
    if (source.image) {
      const hero = main.locator("img.hero-image");
      await expect.poll(() => hero.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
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
  await form.getByLabel("Phone or email").fill("test@example.invalid");
  await form.getByLabel("ZIP code").fill("00000");
  await form.getByLabel("How should we reply?").selectOption({ label: "Email" });
  await form.getByLabel("Project details").fill("Test only");
  await form.getByLabel("Phone or email").press("Enter");
  await expect(form.getByLabel("Project details")).toHaveValue("Test only");
  expect(requests).toEqual([]);
});
