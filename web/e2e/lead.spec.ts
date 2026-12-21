import { expect, test } from "@playwright/test";
import { pages } from "./pages";

test("API accepts the exact POST path and normal page redirects have a destination", async ({ request, baseURL }) => {
  const page = await request.get("/services?utm_source=fixture", { maxRedirects: 0 });
  expect(page.status()).toBe(301);
  expect(new URL(page.headers().location!, baseURL).href).toBe(baseURL + "/services/?utm_source=fixture");
  expect((await request.get("/services/", { maxRedirects: 0 })).status()).toBe(200);
  const config = await request.get("/api/lead", { maxRedirects: 0 });
  expect(config.status()).toBe(200);
  expect((await config.json()).mode).toBe("demo");
  const post = await request.post("/api/lead", { data: {}, headers: { origin: baseURL! }, maxRedirects: 0 });
  expect(post.status()).toBe(400);
  expect(post.headers()["cache-control"]).toBe("no-store");
});

test("submits a local sample from a second page and keeps attribution and CRM configuration separated", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const external: string[] = [];
  const submits: string[] = [];
  const requests: string[] = [];
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== baseURL) {
      external.push(url.hostname);
      return route.abort();
    }
    if (request.method() === "POST") {
      requests.push(url.pathname);
      submits.push(request.postData() ?? "");
    }
    return route.continue();
  });
  await page.goto("/?utm_source=fixture&ref=example&unrelated=drop_this", { waitUntil: "networkidle" });
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("gh-visit-v1") ?? "null")))
    .toMatchObject({ landingPage: "/", utmSource: "fixture", partnerCode: "example" });
  await page.goto(pages[1].url, { waitUntil: "networkidle" });
  const form = page.getByRole("form", { name: "Request an estimate" });
  await form.scrollIntoViewIfNeeded();
  await expect(form.getByRole("button", { name: "Request an estimate" })).toBeEnabled();
  await form.getByLabel("Email address").fill("test@example.invalid");
  await form.getByLabel("How should we reply?").selectOption({ label: "Email" });
  await form.getByLabel("ZIP code").fill("00000");
  await form.getByLabel("Project details").fill("Synthetic test only.");
  await expect(form).toContainText("Local test only");
  expect(await page.content()).not.toMatch(/CRM_SITE_TOKEN|CRM_BASE_URL|LEAD_ALERT_URL|LEAD_ALERT_SIGNING_KEY|Bearer /);
  // This real browser interaction respects the minimum completion interval.
  await page.waitForTimeout(1600);
  await form.getByRole("button", { name: "Request an estimate" }).click();
  await expect(page).toHaveURL(/\/thank-you\/\?demo=1$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Test request complete");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(external).toEqual([]);
  expect(requests).toEqual(["/api/lead"]);
  const data = submits[0]!;
  expect(data).toContain('name="email"\r\n\r\ntest@example.invalid');
  expect(data).toContain('name="reply"\r\n\r\nEmail');
  expect(data).toContain('name="landingPage"\r\n\r\n/\r\n');
  expect(data).toContain('name="submitPage"\r\n\r\n' + pages[1].url);
  expect(data).toContain('name="utmSource"\r\n\r\nfixture');
  expect(data).toContain('name="partnerCode"\r\n\r\nexample');
  expect(data).not.toMatch(/drop_this|CRM_SITE_TOKEN|Bearer /);
  const stored = await page.evaluate(() => JSON.stringify(sessionStorage));
  expect(stored).not.toMatch(/test@example|Synthetic test|drop_this|gh-pending/);
});

for (const [path, kind] of [["/contact/", "estimate"], ["/partners/", "partner"]] as const) {
  test(kind + " requires email and resets the reply choice if a number is cleared", async ({ page }) => {
    const posted: string[] = [];
    await page.route("**/api/lead", route => {
      if (route.request().method() === "GET") return route.continue();
      posted.push(route.request().method());
      return route.abort();
    });
    await page.goto(path);
    const form = page.locator('form[data-intent="' + kind + '"]');
    await form.scrollIntoViewIfNeeded();
    await expect(form.locator('button[type="submit"]')).toBeEnabled();
    const email = form.getByLabel("Email address");
    const phone = form.getByLabel("Phone number (optional)");
    const choice = form.getByLabel("How should we reply?");
    await expect(email).toHaveAttribute("type", "email");
    await expect(email).toHaveAttribute("required", "");
    await expect(phone).not.toHaveAttribute("required", "");
    await expect(choice).toHaveValue("Email");
    await expect(choice.locator("option", { hasText: "Call" })).toBeDisabled();
    await expect(choice.locator("option", { hasText: "SMS" })).toBeDisabled();
    await phone.fill("303-555-0101");
    await choice.selectOption("SMS");
    await expect(choice).toHaveValue("SMS");
    await expect(email).toHaveJSProperty("value", "");
    expect(await email.evaluate(el => (el as HTMLInputElement).checkValidity())).toBe(false);
    await email.fill("test@invalid");
    expect(await email.evaluate(el => (el as HTMLInputElement).checkValidity())).toBe(false);
    await email.fill("fixture+job@example.invalid");
    await choice.selectOption("Call");
    await phone.clear();
    await expect(choice).toHaveValue("Email");
    await expect(email).toHaveValue("fixture+job@example.invalid");
    expect(await email.evaluate(el => (el as HTMLInputElement).checkValidity())).toBe(true);
    expect(await phone.evaluate(el => (el as HTMLInputElement).checkValidity())).toBe(true);
    expect(posted).toEqual([]);
  });
}
