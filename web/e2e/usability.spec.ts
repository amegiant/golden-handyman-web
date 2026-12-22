import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { business } from "../src/config/business";
import { pages } from "./pages";

test("contact actions stay reachable while scrolling and clear the footer", async ({ page }, info) => {
  test.setTimeout(75_000);
  const mobile = info.project.name === "390";
  for (const path of ["/", pages[1].url, "/handyman-denver/", "/blog/"]) {
    await page.goto(path);
    const actions = page.getByRole("group", { name: "Quick contact" });
    await expect(actions).toHaveCount(1);
    await expect(actions.getByRole("link", { name: /^Call/ })).toHaveAttribute("href", business.tel);
    await expect(actions.getByRole("link", { name: "Text us" })).toHaveAttribute("href", business.sms);
    await expect(actions).toBeInViewport();
    expect(await actions.locator("a").evaluateAll(links =>
      links.every(link => link.clientHeight >= 44 && link.clientWidth >= 44))).toBe(true);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight / 2));
    await expect(actions).toBeInViewport();
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect(actions).toBeInViewport();
    const footerLink = page.locator(".footer-legal a").last();
    await expect(footerLink).toBeInViewport();
    if (mobile) {
      const footer = await page.locator(".site-footer").boundingBox();
      const bar = await actions.boundingBox();
      expect(footer!.y + footer!.height).toBeLessThanOrEqual(bar!.y + 1);
    }
    await expect(page.getByRole("main").getByText("Pick a time", { exact: true })).toHaveCount(0);
    if (path === "/") await expect(page.locator(".home-hero .trust")).toHaveCount(1);
    else if (path !== "/blog/") await expect(page.locator(".gh-actions + .trust")).toHaveCount(1);
  }
});

test("puts the request first and reviews above projects, with a keyboard-accessible monochrome logo row", async ({ page }) => {
  await page.goto("/");
  const y = async (selector: string) => (await page.locator(selector).boundingBox())!.y;
  const order = await Promise.all([".home-form", ".home-steps", ".home-lessons", ".home-reviews", ".home-work", ".home-faq"].map(y));
  expect(order).toEqual(order.toSorted((a, b) => a - b));
  await expect(page.locator(".home-quotes blockquote")).toHaveCount(9);
  await expect(page.locator(".home-quotes blockquote:visible")).toHaveCount(3);
  await expect(page.locator(".review-count")).toHaveCount(0);
  await page.locator(".home-quotes summary").press("Enter");
  await expect(page.locator(".home-quotes blockquote:visible")).toHaveCount(9);
  const brands = page.locator(".tg-commercial__list");
  await expect(brands.locator("img")).toHaveCount(14);
  await expect(brands.locator("img").first()).toHaveCSS("filter", "grayscale(1)");
  expect(await brands.evaluate(row => row.scrollWidth > row.clientWidth &&
    new Set([...row.children].map(item => item.getBoundingClientRect().y)).size === 1)).toBe(true);
  await brands.focus();
  await brands.press("ArrowRight");
  await expect.poll(() => brands.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
});

test("opens the home request as one box and keeps it open once the visitor starts", async ({ page }, info) => {
  await page.goto("/", { waitUntil: "networkidle" });
  const form = page.getByRole("form", { name: "Request an estimate" });
  const box = form.getByLabel("Project details");
  const send = form.getByRole("button", { name: "Request an estimate" });
  const others = ["Email address", "ZIP code", "Photos (up to 5)", "Phone number (optional)", "Name (optional)"].map(name => form.getByLabel(name));
  await expect(send).toBeEnabled();
  await expect(send).toBeInViewport({ ratio: 1 });
  for (const field of others) await expect(field).toBeHidden();
  // An empty request brings the visitor to the box instead of sending.
  await send.click();
  await expect(box).toBeFocused();
  for (const field of others) await expect(field).toBeVisible();
  await box.fill("Patch a wall");
  const visited = [];
  for (let i = 0; i < 8; i++) {
    visited.push(await page.evaluate(() => document.activeElement?.getAttribute("name")));
    if (visited.at(-1) === "name") break;
    await page.keyboard.press("Tab");
  }
  expect(visited).toEqual(["message", "email", "zip", "photos", "phone", "name"]);
  await box.fill("");
  await box.blur();
  for (const field of others) await expect(field).toBeVisible();
  if (info.project.name !== "390") await expect(send).toBeInViewport();
});

test.describe("home request without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("still opens from one box", async ({ page }) => {
    await page.goto("/");
    const form = page.getByRole("form", { name: "Request an estimate" });
    await expect(form.getByLabel("Email address")).toBeHidden();
    await form.getByLabel("Project details").fill("Patch a wall");
    await expect(form.getByLabel("Email address")).toBeVisible();
    await expect(form.getByLabel("ZIP code")).toBeVisible();
  });
});

test("compresses up to five local samples and rejects unreadable, oversized or excessive selections", async ({ page }) => {
  test.setTimeout(80_000);
  const network: string[] = [];
  await page.goto(pages[1].url, { waitUntil: "networkidle" });
  page.on("request", r => { if (r.method() !== "GET") network.push(r.method()); });
  const form = page.getByRole("form", { name: "Request an estimate" });
  await expect(page.locator("main")).not.toContainText("Use the Contact form instead");
  await expect(page.locator("main").getByText(/does not confirm a price or appointment/i)).toHaveCount(1);
  await page.locator(".gh-request").first().click();
  await expect(form).toBeVisible();
  const field = form.getByLabel("Photos (up to 5)");
  const status = form.locator("#photo-status");
  const buffer = await sharp({ create: { width: 2000, height: 1200, channels: 3, background: "#eed023" } }).png().toBuffer();
  const sample = { name: "fixture.png", mimeType: "image/png", buffer };
  await field.setInputFiles(Array(6).fill(sample));
  await expect(status).toHaveText(/up to 5/);
  for (const invalid of [Buffer.from("invalid"), Buffer.alloc(12 * 1024 * 1024 + 1)]) {
    await field.setInputFiles({ ...sample, buffer: invalid });
    await expect(status).toHaveText(/readable/);
    await expect(field).toHaveValue("");
  }
  await field.setInputFiles(Array(5).fill(sample));
  await expect(status).toHaveText("5 photos ready.");
  const photos = await field.evaluate(async el => {
    const files = (el as HTMLInputElement).files!;
    const image = await createImageBitmap(files[0]!);
    const info = [files.length, files[0]!.name, files[0]!.type, image.width, image.height];
    image.close();
    return info;
  });
  expect(photos).toEqual([5, "project-1.jpg", "image/jpeg", 1600, 960]);
  await form.getByRole("button", { name: "Remove photos" }).click();
  await expect(field).toHaveValue("");
  expect(network).toEqual([]);
});


test("keeps each focused estimate control above the mobile contact bar", async ({ page }, info) => {
  if (info.project.name !== "390") await page.setViewportSize({ width: 360, height: 670 });
  await page.goto(pages[1].url);
  await page.locator(".gh-request").first().click();
  await page.locator('.estimate textarea[name="message"]').focus();
  const visited = [];
  for (let i = 0; i < 12; i++) {
    const state = await page.evaluate(() => {
      const current = document.activeElement!;
      const bounds = current.getBoundingClientRect();
      const bar = document.querySelector(".mobile-actions")!.getBoundingClientRect();
      return { name: current.getAttribute("name"), visible: bounds.top >= 0 && bounds.bottom <= bar.top };
    });
    expect(state.visible, state.name ?? "control").toBe(true);
    visited.push(state.name);
    if (state.name === "name") break;
    await page.keyboard.press("Tab");
  }
  expect(visited).toEqual(["message", "photos", "email", "phone", "zip", "name"]);
});

test("keeps booking and partner fields clear of the contact bar during keyboard entry", async ({ page }, info) => {
  if (info.project.name !== "390") await page.setViewportSize({ width: 360, height: 670 });
  await page.route("**/api/booking?*", route => route.fulfill({ json: { offer: {
    path: pages[1].url, laborCents: 123,
    slots: [{ start: "2099-01-05T15:00:00.000Z", end: "2099-01-05T17:00:00.000Z", label: "Jan 5" }],
  } } }));
  for (const [path, kind, expected] of [
    [pages[1].url, "booking", ["start", "email", "phone", "address", "zip", "name", "message"]],
    ["/partners/", "partner", ["company", "email", "phone", "message", "properties"]],
  ] as const) {
    await page.goto(path);
    const form = page.locator('form[data-intent="' + kind + '"]');
    await form.locator('[name="' + expected[0] + '"]').focus();
    await expect(form.locator('button[type="submit"]')).toBeEnabled();
    for (const name of [...expected, "submit"]) {
      const control = form.locator(name === "submit" ? 'button[type="submit"]' : '[name="' + name + '"]');
      await expect(control).toBeFocused();
      const visible = await control.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        return bounds.top >= 0 && bounds.bottom <= document.querySelector(".mobile-actions")!.getBoundingClientRect().top;
      });
      expect(visible, kind + " " + name).toBe(true);
      if (name !== "submit") await page.keyboard.press("Tab");
    }
  }
});
