import { expect, test } from "@playwright/test";
import { observeNavigation, layer as captured } from "./measurement";
import { business } from "../src/config/business";
import { parseSitemap } from "../scripts/inventory/parse";

test("finds the partners page in navigation and XML with the approved GlassPro listing", async ({ page, request }, info) => {
  const sitemap = parseSitemap(await (await request.get("/page-sitemap.xml")).text());
  expect(sitemap.locations.filter(url => url === business.origin + "/partners/")).toHaveLength(1);
  await page.goto("/");
  if (info.project.name === "390") await page.locator(".menu-toggle > summary").click();
  await page.locator("#main-navigation").getByRole("link", { name: "Partners" }).click();
  await expect(page).toHaveURL(/\/partners\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Our partners");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", business.origin + "/partners/");
  await expect(page.getByRole("form", { name: "Send partnership request" })).toBeVisible();
  const card = page.locator(".partner-list li");
  await expect(card).toHaveCount(1);
  await expect(card.getByRole("heading", { name: "GlassPro" })).toBeVisible();
  await expect(card).toContainText("Window & gutter cleaning");
  const link = card.getByRole("link", { name: "Get a quote from GlassPro" });
  await expect(link).toHaveAttribute("href", "https://glassprocleaning.com/");
  await expect(link).toHaveAttribute("rel", /sponsored nofollow/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("keeps a partner referral across tabs, submits a demo request and records the right conversion", async ({ page, context, baseURL }) => {
  test.setTimeout(75_000);
  const submissions: string[] = [];
  const external: string[] = [];
  await context.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== baseURL) {
      external.push(url.hostname);
      return route.abort();
    }
    if (url.pathname === "/api/analytics") return route.fulfill({ json: { config: { mode: "debug", enhanced: false } } });
    if (request.method() === "POST") submissions.push(request.postData() ?? "");
    return route.continue();
  });
  await page.goto("/?ref=fixture-12", { waitUntil: "networkidle" });
  const entry = await page.evaluate(() => {
    const record = JSON.parse(localStorage.getItem("gh-referral-v1") ?? "{}");
    return { code: record.code, days: Math.round((record.expires - Date.now()) / 86_400_000) };
  });
  expect(entry).toEqual({ code: "fixture-12", days: 30 });
  const next = await context.newPage();
  await next.addInitScript(observeNavigation);
  await next.goto("/partners/?ref=invalid%2Fcode");
  await next.getByRole("button", { name: "Allow", exact: true }).click();
  await expect.poll(() => next.evaluate(() => window.dataLayer?.length ?? 0)).toBeGreaterThan(0);
  const form = next.getByRole("form", { name: "Send partnership request" });
  await form.scrollIntoViewIfNeeded();
  const send = form.getByRole("button", { name: "Send partnership request" });
  await expect(send).toBeEnabled();
  await form.getByLabel("Company", { exact: true }).fill("Fixture company");
  await form.getByLabel("Email address").fill("test@example.invalid");
  await form.getByLabel("What does your company do?").fill("Test activity");
  await form.getByLabel("How many properties do you manage?").fill("0");
  await next.waitForTimeout(1600);
  await send.click();
  await expect(next).toHaveURL(/\/thank-you\/\?demo=1$/);
  expect(submissions).toHaveLength(1);
  expect(submissions[0]).toContain('name="partnerCode"\r\n\r\nfixture-12');
  expect(submissions[0]).toContain('name="intent"\r\n\r\npartner');
  expect(submissions[0]).toContain('name="email"\r\n\r\ntest@example.invalid');
  expect(submissions[0]).toContain('name="reply"\r\n\r\nEmail');
  const layer = await captured(next);
  expect(layer).toContain('"event":"partner_apply"');
  expect(layer).not.toMatch(/test@example|Fixture company|fixture-12|estimate_submit|estimate_start/);
  expect(external).toEqual([]);
  await next.close();
});
