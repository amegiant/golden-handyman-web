// Run on stdin with the built image and --network none. No requests leave loopback.
import assert from "node:assert/strict";
import { accessSync, constants, existsSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { load } from "cheerio";
import sharp from "sharp";

assert.ok(process.getuid() > 0);
for (const path of ["scripts/start.ts", "scripts/lead-worker.ts", "content/paths.json", "content/publications.json",
  "next.config.ts", "public", "src/server/leads", "src/lib/lead-contact.ts"]) {
  assert.throws(() => accessSync(path, constants.W_OK), { code: "EACCES" });
}
for (const path of [".next/cache", ".next/server/app", ".next/server/route-cache"]) accessSync(path, constants.W_OK);
for (const name of [".env", ".env.local", ".git", "docs", "inventory", "reports", "node_modules/vitest",
  "node_modules/@playwright/test", "scripts/prepare-publication.ts", "page-review.json", "/run/secrets/proxy_ca"]) assert.equal(existsSync(name), false, name);
// The worker runs directly from the runtime filesystem, outside the Next.js
// bundle. Importing the script loads its dependencies without starting delivery.
await import(resolve("scripts/lead-worker.ts"));
const { parseSubmission } = await import(resolve("src/server/leads/input.ts"));
const { Outbox } = await import(resolve("src/server/leads/queue.ts"));
const { processDue } = await import(resolve("src/server/leads/delivery.ts"));
const queue = new Outbox(":memory:");
try {
  const now = Date.now();
  const ref = randomUUID();
  const form = new FormData();
  for (const [field, value] of Object.entries({
    externalRef: ref, startedAt: String(now - 3000), submitPage: "/contact/", zip: "80202",
    reply: "Email", message: "Offline test",
  })) form.set(field, value);
  await assert.rejects(parseSubmission(form, now), { status: 400 });
  form.set("email", "invalid");
  await assert.rejects(parseSubmission(form, now), { status: 400 });
  form.set("email", "sample@example.invalid");
  const picture = await sharp({ create: { width: 8, height: 8, channels: 3, background: "white" } }).png().toBuffer();
  form.append("photos", new File([picture], "sample.png", { type: "image/png" }));
  const submission = await parseSubmission(form, now);
  assert.equal(queue.enqueue(submission, now), true);
  const attempts = [];
  const target = {
    async intake(lead) {
      attempts.push([lead.externalRef, lead.email, lead.phone]);
      if (attempts.length === 1) throw new Error("Simulated outage");
      return "offline-job";
    },
    async upload(job, id, images) {
      attempts.push([job, id, images.length, images[0].length]);
    },
    async alert() { attempts.push("unexpected alert"); },
  };
  await processDue(queue, target, () => now);
  assert.equal(queue.status(ref).delivered, false);
  await processDue(queue, target, () => now + 60_000);
  assert.equal(queue.status(ref).delivered, true);
  assert.equal(queue.enqueue(submission, now + 61_000), false);
  await processDue(queue, target, () => now + 62_000);
  const expected = [ref, "sample@example.invalid", undefined];
  assert.deepEqual(attempts, [expected, expected, ["offline-job", ref, 1, submission.photos[0].length]]);
  console.log("Offline delivery retry and replay checks passed");
} finally {
  queue.close();
}

const production = process.env.SITE_ENV === "production";
const web = "http://127.0.0.1:3000";
const read = (path, init) => fetch(web + path, {
  redirect: "manual", signal: AbortSignal.timeout(10_000), ...init,
});
const server = spawn(process.execPath, ["scripts/container.ts", "web"], { stdio: ["ignore", "inherit", "inherit"] });
try {
  for (let i = 0; i < 80 && server.exitCode === null; i++) {
    try {
      const response = await read("/");
      await response.body?.cancel();
      if (response.ok) break;
    } catch { /* wait for the private renderer */ }
    await delay(250);
  }
  assert.equal(server.exitCode, null);
  const execute = (mode, env = {}) => spawnSync(process.execPath, ["scripts/container.ts", mode], {
    env: { ...process.env, ...env }, encoding: "utf8", timeout: 15_000,
  });
  const health = execute("health");
  assert.equal(health.status, 0, health.stderr);
  const wrong = execute("health", { SITE_ENV: production ? "staging" : "production" });
  assert.match(wrong.stderr, /must match/);
  if (!production) for (const name of ["LEAD_MODE", "CRM_PUBLIC_READS", "ANALYTICS_MODE", "SITE_ADMIN_MODE", "SITE_PHOTOS"]) {
    const guarded = execute("health", { [name]: "enabled" });
    assert.match(guarded.stderr, /disabled/);
  }
  const service = "/services/plumbing-fixtures/garbage-disposal-installation/";
  for (const path of ["/", "/handyman-denver/", service, "/partners/", "/sitemap_index.xml", "/page-sitemap.xml",
    "/robots.txt", "/llms.txt"]) {
    const response = await read(path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("x-robots-tag"), production ? null : "noindex", path);
    const content = await response.text();
    assert.ok(!content.includes("new.golden-handyman.com"));
    if (path.endsWith("/")) {
      assert.equal(response.headers.get("content-encoding"), "gzip");
      const $ = load(content);
      assert.ok($("main h1").text().trim());
      assert.ok($('main script[type="application/ld+json"]').length);
      assert.equal($("link[rel=canonical]").attr("href"), "https://golden-handyman.com" + path);
      assert.equal($("script[src]").length, 1);
      assert.match($("script[src]").attr("src"), /^\/enhance\/public-[\w-]+\.js$/);
      const asset = await read($("script[src]").attr("src"));
      assert.equal(asset.status, 200);
      await asset.body?.cancel();
    } else assert.ok(content.includes("https://golden-handyman.com/"));
  }
  for (const [from, target] of [[service.slice(0, -1), service], ["/feed", "/blog/"], ["/sitemap.xml", "/sitemap_index.xml"]]) {
    const response = await read(from);
    assert.equal(response.status, 301);
    assert.equal(new URL(response.headers.get("location"), web).pathname, target);
    await response.body?.cancel();
  }
  for (const path of ["/admin/", "/admin/editor/", "/api/admin/editor"]) {
    const response = await read(path);
    assert.equal(response.status, 404, path);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.match(response.headers.get("x-robots-tag"), /noindex/);
    assert.ok(!(await response.text()).includes("Save private draft"));
  }
  for (const path of ["/api/admin/editor", "/api/admin/photos", "/api/admin/reshoots", "/api/site/refresh?feed=photos"]) {
    const response = await read(path, { method: "POST" });
    assert.equal(response.status, 404, path);
    await response.body?.cancel();
  }
  const api = await read("/api/lead");
  assert.equal((await api.json()).mode, "off");
  const submission = await read("/api/lead", { method: "POST" });
  assert.equal(submission.status, 503);
  await submission.body?.cancel();
  console.log("Offline image checks passed", process.env.SITE_ENV);
} finally {
  server.kill("SIGTERM");
}
