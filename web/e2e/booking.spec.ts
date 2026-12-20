import { expect, test } from "@playwright/test";
import { pages } from "./pages";

const path = pages[1].url;
const slots = [
  { start: "2099-01-05T15:00:00.000Z", end: "2099-01-05T17:00:00.000Z", label: "Mon, Jan 5 · 8:00 AM – 10:00 AM" },
  { start: "2099-01-05T19:00:00.000Z", end: "2099-01-05T21:00:00.000Z", label: "Mon, Jan 5 · 12:00 PM – 2:00 PM" },
];
const offer = { path, laborCents: 123, slots };

test("keeps estimates when no price or calendar is available", async ({ page, request }) => {
  const response = await request.get("/api/booking?path=" + encodeURIComponent(path));
  expect(await response.json()).toEqual({ offer: null });
  await page.goto(path, { waitUntil: "networkidle" });
  await expect(page.locator(".booking-link, #pick-a-time")).toHaveCount(0);
  await expect(page.getByRole("form", { name: "Request an estimate" })).toHaveCount(1);
});

test("offers only free windows, keeps form values after a conflict and sends the second preference", async ({ page, baseURL }) => {
  test.setTimeout(60_000);
  const sent: string[] = [];
  const external: string[] = [];
  await page.route("**/*", route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin !== baseURL) {
      external.push(url.hostname);
      return route.abort();
    }
    if (url.pathname === "/api/booking") {
      expect(url.searchParams.get("path")).toBe(path);
      return route.fulfill({ json: { offer } });
    }
    if (url.pathname === "/api/lead" && request.method() === "POST") {
      sent.push(request.postData() ?? "");
      if (sent.length === 1) return route.fulfill({
        status: 409, json: { error: "That time is no longer available. Please choose another window.",
          code: "booking_changed", offer: { ...offer, slots: slots.slice(1) } },
      });
      return route.fulfill({ status: 201, json: { demo: true, accepted: true } });
    }
    return route.continue();
  });
  await page.goto(path);
  const link = page.getByRole("link", { name: /Pick a time/ });
  await expect(link).toContainText("from $1.23, labor");
  await link.click();
  const form = page.getByRole("form", { name: "Request this time" });
  const times = form.getByLabel("Preferred time in Denver");
  await expect(times.locator("option")).toHaveCount(3);
  await times.selectOption(slots[0]!.start);
  await expect(form.getByLabel("Email address")).toHaveAttribute("required", "");
  await expect(form.getByLabel("Phone number")).not.toHaveAttribute("required", "");
  await expect(form.getByLabel("Service address and city")).toHaveAttribute("required", "");
  await form.getByLabel("Email address").fill("booking@example.invalid");
  await expect(form.getByLabel("How should we reply?")).toHaveValue("Email");
  await form.getByLabel("Service address and city").fill("Fixture street");
  await form.getByLabel("ZIP code").fill("00000");
  const send = form.getByRole("button", { name: "Request this time" });
  await send.click();
  await expect(form.getByRole("alert")).toContainText("no longer available");
  await expect(times.locator("option")).toHaveCount(2);
  await expect(times).not.toContainText(slots[0]!.label);
  await expect(times).toHaveValue("");
  await expect(form.getByLabel("Service address and city")).toHaveValue("Fixture street");
  await expect(form.getByLabel("Email address")).toHaveValue("booking@example.invalid");
  await expect(form.getByLabel("Phone number")).toHaveValue("");
  await times.selectOption(slots[1]!.start);
  await expect(form.locator("#chosen-time")).toHaveText(slots[1]!.label);
  if (page.viewportSize()!.width === 390) await expect(form.locator("#chosen-time")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await send.click();
  await expect(page).toHaveURL(/\/thank-you\/\?demo=1$/);
  expect(sent).toHaveLength(2);
  for (const [index, body] of sent.entries()) {
    expect(body).toContain(slots[index]!.start);
    expect(body).toContain(slots[index]!.end);
    expect(body).toContain("Fixture street");
    expect(body).toContain('name="email"\r\n\r\nbooking@example.invalid');
    expect(body).toContain('name="reply"\r\n\r\nEmail');
    expect(body).toContain('name="intent"\r\n\r\nbooking');
  }
  const refs = sent.map(body => body.match(/name="externalRef"\r\n\r\n([^\r]+)/)?.[1]);
  expect(refs[0]).toBeTruthy();
  expect(refs[0]).not.toBe(refs[1]);
  expect(external).toEqual([]);
});
