import { expect, test } from "@playwright/test";

test("owner-only routes and images are closed by default", async ({ request }) => {
  const admin = await request.get("/admin/");
  expect(admin.status()).toBe(404);
  expect(admin.headers()["x-robots-tag"]).toContain("noindex");
  expect(admin.headers()["cache-control"]).toContain("no-store");
  expect(await admin.text()).not.toContain("Approved here");
  expect((await request.post("/api/site/refresh?feed=photos")).status()).toBe(404);
  expect((await request.post("/api/admin/reshoots")).status()).toBe(404);
  expect((await request.get("/admin/editor/")).status()).toBe(404);
  expect((await request.get("/api/admin/editor")).status()).toBe(404);
  expect((await request.post("/api/admin/editor")).status()).toBe(404);
  const post = await request.post("/api/admin/photos");
  expect(post.status()).toBe(404);
  expect(post.headers()["cache-control"]).toContain("no-store");
  expect((await request.get("/api/work-photo")).status()).toBe(404);
});
