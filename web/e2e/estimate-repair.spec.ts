import { test, expect } from "@playwright/test";

const tv = "/tv-mounting-in-the-denver-area/";

test("the service menu remains reachable at the estimate, including individual TV services", async ({ page }) => {
  await page.goto(tv);
  await page.locator(".gh-actions a[href='#request-estimate']").first().click();
  await expect(page.locator("#request-estimate h2")).toBeInViewport();
  if (page.viewportSize()!.width <= 1024) {
    const trigger = page.locator(".menu-toggle > summary");
    await expect(trigger).toBeInViewport();
    await trigger.click();
  }
  await page.locator(".services-toggle > summary").click();
  await page.locator(".service-menu summary", { hasText: "TV & Entertainment Setup" }).click();
  await page.locator('.service-menu a[href$="/lg-tv-mounting/"]').click();
  await expect(page).toHaveURL(tv + "lg-tv-mounting/");
  await expect(page.locator("form[data-intent=estimate]")).toHaveCount(1);
  await expect(page.locator(".project-fields")).toHaveCount(0);
});

test("a failed configuration lookup can be retried without losing a draft or sending it", async ({ page }) => {
  let reads = 0;
  let posts = 0;
  await page.route("**/api/lead", route => {
    if (route.request().method() !== "GET") { posts++; return route.abort(); }
    if (++reads === 1) return route.fulfill({ status: 503, json: { error: "Fixture" } });
    return route.continue();
  });
  await page.goto("/contact/#form-field-name");
  const form = page.locator('form[data-intent="estimate"]');
  await form.getByLabel("Project details").fill("Synthetic draft.");
  const button = form.getByRole("button", { name: "Request an estimate" });
  await expect(button).toBeDisabled();
  await form.getByRole("button", { name: "Reconnect" }).click();
  await expect(button).toBeEnabled();
  await expect(form.getByLabel("Project details")).toHaveValue("Synthetic draft.");
  expect(reads).toBe(2);
  expect(posts).toBe(0);
});

test("asks for the work in the visitor's own words and names the service only on its own page", async ({ page }) => {
  const post: string[] = [];
  await page.route("**/api/lead", route => {
    if (route.request().method() === "POST") post.push(route.request().postData() || "");
    return route.continue();
  });
  const city = "/handyman-broomfield/";
  const service = tv + "samsung-tv-mounting/";
  for (const url of [city, service]) {
    await page.goto(url + "#request-estimate");
    const form = page.locator('form[data-intent="estimate"]');
    await expect(form).toContainText("Local test only");
    await expect(page.locator(".project-fields")).toHaveCount(0);
    await expect(form.locator('select, input[type="radio"], input[type="checkbox"]')).toHaveCount(0);
    await expect(form.locator("[name=message], [name=email], [name=zip]").first()).toHaveAttribute("name", "message");
    await expect(form.getByLabel("Email address")).toHaveAttribute("required", "");
    await expect(form.getByLabel("Phone number (optional)")).not.toHaveAttribute("required");
    await form.getByLabel("Project details").fill("Synthetic check.");
    await form.getByLabel("Email address").fill("test@example.invalid");
    await form.getByLabel("ZIP code").fill("00000");
    await page.waitForTimeout(1600);
    await form.getByRole("button", { name: "Request an estimate" }).click();
    await expect(page).toHaveURL(/\/thank-you\/\?demo=1$/);
    expect(post.at(-1)).toContain('name="submitPage"\r\n\r\n' + url);
  }
  expect(post).toHaveLength(2);
  expect(post[0]).not.toMatch(/name="(?:service|work)"/);
  expect(post[1]).toContain('name="service"\r\n\r\nSamsung TV Mounting');
});
