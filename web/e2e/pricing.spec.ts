import { expect, test } from "@playwright/test";
import { lightingPath, newHeading } from "../scripts/pricing-change";
import { mentionsTimeRate } from "../src/lib/price-policy";

test("only the two original length rates are available in the lighting calculator", async ({ page }) => {
  const submissions: string[] = [];
  page.on("request", request => { if (request.method() !== "GET") submissions.push(request.method()); });
  await page.goto(lightingPath);
  const box = page.locator("#gh-lights-planner");
  const feet = box.getByLabel("Linear feet", { exact: true });
  await expect(feet).toBeEnabled();
  await feet.fill("100");
  await expect(box.locator(".gh-lights-total")).toHaveText("$350.00");
  await box.getByLabel("House height").selectOption("2");
  await feet.fill("125.5");
  await feet.press("Enter");
  await expect(box.locator(".gh-lights-total")).toHaveText("$564.75");
  await expect.poll(() => box.locator(".gh-lights-total").evaluate(total => {
    const bar = document.querySelector<HTMLElement>(".mobile-actions");
    return total.getBoundingClientRect().bottom <= (bar?.getBoundingClientRect().top || innerHeight);
  })).toBe(true);
  await box.locator("summary").click();
  await expect(box.getByLabel("Estimate details")).toHaveValue(/Two-story house\n125.5 linear ft × \$4\.50\/ft/);
  expect(mentionsTimeRate(await page.locator("body").innerText())).toBe(false);
  expect(mentionsTimeRate(await page.locator("script[type='application/ld+json']").allTextContents().then(a => a.join(" ")))).toBe(false);
  await expect(page.getByRole("heading", { name: newHeading })).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await box.getByRole("button", { name: "Reset" }).click();
  await expect(feet).toBeFocused();
  await expect(feet).toHaveValue("");
  await expect(box.locator(".gh-lights-total")).toHaveText("—");
  await feet.fill("-1");
  await box.getByRole("button", { name: "Calculate estimate" }).click();
  await expect(box.getByRole("alert")).toContainText("positive number");
  await expect(box.locator("details")).toBeHidden();
  expect(submissions).toEqual([]);
});

test("server-rendered pricing remains useful without JavaScript", async ({ browser, baseURL, viewport }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL, viewport });
  try {
    const page = await context.newPage();
    await page.goto(lightingPath);
    const box = page.locator("#gh-lights-planner");
    await expect(box).toContainText("$3.50 per linear foot");
    await expect(box).toContainText("$4.50 per linear foot");
    await expect(box.getByRole("link", { name: "Request an Estimate" })).toHaveAttribute("href", "/contact/#gh-request-section");
    await expect(box.getByRole("button", { name: "Calculate estimate" })).toBeDisabled();
    expect(mentionsTimeRate(await page.locator("main").innerText())).toBe(false);
  } finally { await context.close(); }
});
