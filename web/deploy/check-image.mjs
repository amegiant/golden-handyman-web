// Run on stdin with the built image and --network none. No requests leave loopback.
import assert from "node:assert/strict";
import { accessSync, constants, existsSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { load } from "cheerio";

assert.ok(process.getuid() > 0);
for (const path of ["scripts/start.ts", "content/paths.json", "content/publications.json", "next.config.ts", "public", "src/server/leads"]) {
  assert.throws(() => accessSync(path, constants.W_OK), { code: "EACCES" });
}
for (const path of [".next/cache", ".next/server/app"]) accessSync(path, constants.W_OK);
for (const name of [".env", ".env.local", ".git", "docs", "inventory", "reports", "node_modules/vitest",
  "node_modules/@playwright/test", "scripts/prepare-publication.ts", "page-review.json", "/run/secrets/proxy_ca"]) assert.equal(existsSync(name), false, name);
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
