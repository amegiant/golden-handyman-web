import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { observeNavigation, events, layer } from "./measurement";
import { pages } from "./pages";

const path = pages[1].url;
const mockPrice = { path, laborCents: 123, slots: [
  { start: "2099-01-05T15:00:00.000Z", end: "2099-01-05T17:00:00.000Z", label: "Sample window" },
] };
const debug = { mode: "debug", enhanced: false };
const configured = { mode: "enabled", ga: "G-FIXTURE", gtm: "GTM-FIXTURE",
  clarity: "fixture", ads: "AW-00000", lead: "fixture", call: "fixture", enhanced: true, pixel: "00000" };

async function mock(page: Page, origin: string, config: object, eventId = "fixture-event") {
  const scripts: string[] = [];
  const submissions: string[] = [];
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== origin) {
      scripts.push(url.hostname);
      return route.fulfill({ contentType: "application/javascript", body: "" });
    }
    if (url.pathname === "/api/analytics") return route.fulfill({ json: { config } });
    if (url.pathname === "/api/booking") return route.fulfill({ json: { offer: mockPrice } });
    if (url.pathname === "/api/lead" && request.method() === "POST") {
      submissions.push(request.postData() ?? "");
      return route.fulfill({ status: 201, json: { demo: true, accepted: true, eventId } });
    }
    return route.continue();
  });
  await page.addInitScript(observeNavigation);
  await page.addInitScript(() => {
    document.addEventListener("click", event => {
      if (event.target instanceof Element && event.target.closest('a[href^="tel:"],a[href^="sms:"]')) event.preventDefault();
    });
  });
  return { scripts, submissions };
}

async function estimate(page: Page) {
  const form = page.getByRole("form", { name: "Request an estimate" });
  await form.scrollIntoViewIfNeeded();
  await form.getByLabel("Email address").fill("fixture@example.invalid");
  await form.getByLabel("ZIP code").fill("00000");
  await form.getByLabel("Project details").fill("Never track this text");
  return form;
}

test("decline persists without loading analytics and the form still works", async ({ page, baseURL }) => {
  const { scripts, submissions } = await mock(page, baseURL!, configured);
  await page.goto(path, { waitUntil: "networkidle" });
  const banner = page.getByRole("complementary", { name: "Optional cookies" });
  await expect(banner).toBeVisible();
  expect(scripts).toEqual([]);
  expect(await banner.evaluate(element => element.clientWidth >= element.scrollWidth)).toBe(true);
  await banner.getByRole("button", { name: "Decline" }).click();
  await page.reload({ waitUntil: "networkidle" });
  await expect(banner).toHaveCount(0);
  const form = await estimate(page);
  await form.getByRole("button", { name: "Request an estimate" }).click();
  await expect(page).toHaveURL(/thank-you/);
  expect(submissions[0]).not.toContain('name="measurement"');
  expect(scripts).toEqual([]);
  expect(await events(page)).toEqual([]);
});

test("debug records the service, contact, price, slot, upload and receipt without form data or third parties", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const { scripts, submissions } = await mock(page, baseURL!, debug);
  await page.goto(path + "?utm_source=fixture&other=discard");
  await page.getByRole("button", { name: "Allow", exact: true }).click();
  await expect.poll(() => events(page)).toContain("service_view");
  const actions = page.getByRole("group", { name: "Quick contact" });
  await actions.getByRole("link", { name: /^Call/ }).click();
  await actions.getByRole("link", { name: "Text us" }).click();
  await page.locator(".booking-link").scrollIntoViewIfNeeded();
  await expect.poll(() => events(page)).toContain("price_view");
  await page.locator(".booking-link").click();
  await expect.poll(() => events(page)).toContain("booking_slot_view");
  const form = await estimate(page);
  const buffer = await sharp({ create: { width: 10, height: 12, channels: 3, background: "#ff0" } }).png().toBuffer();
  await form.getByLabel("Photos (up to 5)").setInputFiles({ name: "private.png", mimeType: "image/png", buffer });
  await expect(form.locator("#photo-status")).toHaveText("1 photo ready.");
  await form.getByRole("button", { name: "Request an estimate" }).click();
  await expect(page).toHaveURL(/thank-you/);
  const names = await events(page);
  for (const name of ["service_view", "call_click", "sms_click", "estimate_start", "estimate_submit", "photo_upload",
    "price_view", "book_click", "booking_slot_view"]) expect(names.filter(x => x === name), name).toHaveLength(1);
  const content = await layer(page);
  expect(content).toContain('"source":"fixture"');
  expect(content).toContain('"service_slug":"garbage-disposal-installation"');
  expect(content).toContain('"event_id":"fixture-event"');
  expect(content).not.toMatch(/private.png|fixture@example|Never track|discard|00000/);
  expect(submissions[0]).toContain('name="measurement"');
  expect(scripts).toEqual([]);
});

test("activates only consented tags, keeps matching optional and supports withdrawal", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const { scripts } = await mock(page, baseURL!, configured);
  await page.goto(path);
  const banner = page.getByRole("complementary", { name: "Optional cookies" });
  const matching = banner.getByRole("checkbox");
  await expect(matching).not.toBeChecked();
  expect(scripts).toEqual([]);
  await matching.check();
  await banner.getByRole("button", { name: "Allow" }).click();
  await expect.poll(() => scripts.length).toBe(4);
  expect(scripts.sort()).toEqual(["connect.facebook.net", "www.clarity.ms", "www.googletagmanager.com", "www.googletagmanager.com"]);
  const phases = await page.locator("script[data-strategy]").evaluateAll(nodes =>
    nodes.map(node => [new URL(node.getAttribute("src")!).hostname, node.getAttribute("data-strategy")]).sort());
  expect(phases).toEqual([
    ["connect.facebook.net", "lazyOnload"], ["www.clarity.ms", "lazyOnload"],
    ["www.googletagmanager.com", "afterInteractive"], ["www.googletagmanager.com", "afterInteractive"],
  ]);
  const form = await estimate(page);
  await form.getByRole("button", { name: "Request an estimate" }).click();
  await expect(page).toHaveURL(/thank-you/);
  const data = await layer(page);
  expect(data).toContain("sha256_email_address");
  expect(data).toContain("AW-00000/fixture");
  expect(data).not.toContain("fixture@example.invalid");
  expect(data).not.toContain("Never track");
  // A document navigation starts a new consented page with its own tags.
  await expect.poll(() => scripts.length).toBe(8);
  const beforeWithdrawal = scripts.length;
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await banner.getByRole("button", { name: "Decline" }).click();
  await expect.poll(() => events(page)).toEqual([]);
  await page.reload({ waitUntil: "networkidle" });
  expect(scripts).toHaveLength(beforeWithdrawal);
});

test("counts a booking request once and keeps address and phone outside the event", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const { scripts } = await mock(page, baseURL!, debug);
  await page.goto(path);
  await page.getByRole("button", { name: "Allow", exact: true }).click();
  await expect.poll(() => events(page)).toContain("page_view");
  await page.locator(".booking-link").click();
  const form = page.getByRole("form", { name: "Request this time" });
  await form.getByLabel("Preferred time in Denver").selectOption({ index: 1 });
  await form.getByLabel("Email address").fill("booking@example.invalid");
  await form.getByLabel("Phone number").fill("303-555-0101");
  await form.getByLabel("Service address and city").fill("Synthetic street");
  await form.getByLabel("ZIP code").fill("00000");
  await form.getByRole("button", { name: "Request this time" }).click();
  await expect(page).toHaveURL(/thank-you/);
  const names = await events(page);
  expect(names.filter(name => name === "booking_submit")).toHaveLength(1);
  expect(names).not.toContain("estimate_submit");
  expect(await layer(page)).not.toMatch(/Synthetic street|303-555|00000|booking@example/);
  expect(scripts).toEqual([]);
});

const gaOnly = { mode: "enabled", ga: "G-FIXTURE", enhanced: false };
type Command = { 0: string; 1: string; 2?: Record<string, unknown> };
async function commands(page: Page): Promise<Command[]> {
  return JSON.parse(await layer(page)).filter((row: Command) => typeof row[0] === "string");
}

test("GA4 sends one clean page view and measures accepted requests once per receipt", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const { scripts } = await mock(page, baseURL!, gaOnly, "ab".repeat(16));
  await page.goto(path + "?private=not-for-tags&utm_source=never-send", {
    referer: "https://www.google.com/search?q=private-search",
  });
  const banner = page.getByRole("complementary", { name: "Optional cookies" });
  await expect(banner).toContainText("Google Analytics");
  await expect(banner).not.toContainText("advertising");
  await expect(banner.getByRole("checkbox")).toHaveCount(0);
  expect(scripts).toEqual([]);
  await banner.getByRole("button", { name: "Allow" }).click();
  await expect.poll(() => scripts.length).toBe(1);
  expect(scripts).toEqual(["www.googletagmanager.com"]);
  const loaded = await commands(page);
  const consent = loaded.find(v => v[0] === "consent")!;
  expect(consent[2]).toMatchObject({
    analytics_storage: "granted", ad_personalization: "denied",
    ad_storage: "denied", ad_user_data: "denied",
  });
  expect(loaded.find(v => v[0] === "set")![1]).toMatchObject({
    page_referrer: "https://www.google.com/", allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  expect(loaded.filter(v => v[0] === "config")).toHaveLength(1);
  expect(loaded.find(v => v[0] === "config")![2]).toMatchObject({ send_page_view: false });
  const events = loaded.filter(v => v[0] === "event");
  for (const name of ["page_view", "service_view"]) {
    expect(events.filter(v => v[1] === name)).toHaveLength(1);
  }
  expect(JSON.stringify(loaded)).not.toMatch(/not-for-tags|private-search|never-send/);
  await page.getByRole("group", { name: "Quick contact" }).getByRole("link", { name: /^Call/ }).click();
  expect((await commands(page)).filter(v => v[1] === "phone_click")).toHaveLength(1);
  for (const attempt of [1, 2]) {
    if (attempt === 2) {
      await page.goto(path);
      await expect.poll(() => scripts.length).toBeGreaterThanOrEqual(3);
    }
    const form = await estimate(page);
    await form.getByRole("button", { name: "Request an estimate" }).click();
    await expect(page).toHaveURL(/thank-you/);
    await expect.poll(() => (page.evaluate(() => window.dataLayer?.length ?? 0))).toBeGreaterThan(1);
    const sent = (await commands(page)).filter(v => v[0] === "event");
    const leads = sent.filter(v => v[1] === "generate_lead");
    expect(leads).toHaveLength(attempt === 1 ? 1 : 0);
    if (attempt === 1) expect(leads[0]?.[2]).toMatchObject({ lead_type: "estimate", send_to: "G-FIXTURE" });
    expect(sent.filter(v => v[1] === "estimate_submit")).toHaveLength(0);
    expect(JSON.stringify(sent)).not.toMatch(/fixture@example|Never track|00000|private-search/);
  }
  const before = scripts.length;
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await banner.getByRole("button", { name: "Decline" }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem("gh-measurement-v1"))).toBe("declined");
  await page.goto(path, { waitUntil: "networkidle" });
  expect(scripts.length).toBe(before);
  expect(await page.evaluate(() => sessionStorage.getItem("gh-ga4-receipts-v1"))).toBeNull();
});

test("GA4 honors Global Privacy Control even after previous consent", async ({ page, baseURL }) => {
  const { scripts } = await mock(page, baseURL!, gaOnly);
  await page.addInitScript(() => {
    localStorage.setItem("gh-measurement-v1", "allowed");
    Object.defineProperty(navigator, "globalPrivacyControl", { value: true });
  });
  await page.goto(path, { waitUntil: "networkidle" });
  await expect(page.getByRole("complementary", { name: "Optional cookies" })).toHaveCount(0);
  expect(scripts).toEqual([]);
  expect(await commands(page)).toEqual([]);
});

test("the cookie question is one slim line that leaves the estimate, call and text buttons in reach", async ({ page, baseURL }) => {
  const { scripts, submissions } = await mock(page, baseURL!, gaOnly);
  for (const [width, height] of [[360, 740], [375, 667]] as const) {
    await page.setViewportSize({ width, height });
    await page.goto("/services/service-areas/centennial/", { waitUntil: "networkidle" });
    const notice = page.getByRole("complementary", { name: "Optional cookies" });
    await expect(notice).toBeVisible();
    const line = (await notice.boundingBox())!;
    const contact = (await page.locator(".mobile-actions").boundingBox())!;
    expect(line.height).toBeLessThanOrEqual(64);
    expect(line.x).toBe(0);
    expect(line.width).toBe(width);
    expect(line.y + line.height).toBeLessThanOrEqual(contact.y + 1);
    const [decline, allow] = await Promise.all(["Decline", "Allow"].map(name =>
      notice.getByRole("button", { name }).evaluate(el => {
        const { height } = el.getBoundingClientRect();
        const { backgroundColor, color, fontSize } = getComputedStyle(el);
        return { height, backgroundColor, color, fontSize };
      })));
    expect(decline).toEqual(allow);
    expect(allow!.height).toBeGreaterThanOrEqual(44);
    const action = page.locator("main .gh-actions").first().getByRole("link", { name: /Request an estimate/i });
    await expect(action).toBeInViewport();
    await action.click({ timeout: 3000 });
    await expect(page).toHaveURL(/#request-estimate$/);
    await expect(page.locator("#request-estimate")).toBeInViewport();
    await expect(notice).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("gh-measurement-v1"))).toBeNull();
  }
  expect(scripts).toEqual([]);
  expect(submissions).toEqual([]);
});
