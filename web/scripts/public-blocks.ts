// Offline contract check. Only a development server can use these examples.
// Do not put this file, fixture captures or fixture responses in an image.
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import sharp from "sharp";
import { tmpdir } from "node:os";
import { mkdir, mkdtemp } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import { resolve } from "node:path";
import { setTimeout as pause } from "node:timers/promises";
import { promisify } from "node:util";
import { chromium } from "@playwright/test";
import { load } from "cheerio";
import { inspectPage } from "./parity/launch.ts";

const host = "127.0.0.1";
const run = promisify(execFile);
const pricePage = "/services/plumbing-fixtures/faucet-replacement/";
const services = ["/services/drywall-repair/", pricePage, "/services/plumbing-fixtures/garbage-disposal-installation/"];
const examples = [
  { path: "/handyman-denver/", city: "Denver", zip: "80202" },
  { path: "/handyman-aurora/", city: "Aurora", zip: "80012" },
  { path: "/services/service-areas/centennial/", city: "Centennial", zip: "80112" },
];
const sample = await sharp({ create: { width: 760, height: 570, channels: 3, background: "#ffd129" } })
  .withExif({ IFD0: { ImageDescription: "PRIVATE-SAMPLE" } }).webp().toBuffer();
const localPhoto = {
  service: pricePage, city: "Denver", kind: "project", approved: true, privacyReviewed: true,
  webp: sample.toString("base64"),
};
let offline = false;
let unexpected = false;
const api = createServer((request, response) => {
  if (request.method !== "GET" || request.headers.authorization || request.headers.cookie) {
    unexpected = true;
    return response.writeHead(403).end();
  }
  if (offline) return response.writeHead(503).end();
  const url = new URL(request.url!, "http://" + host);
  const city = url.searchParams.get("city");
  const route = url.pathname;
  const send = (result: unknown) => response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(result));
  if (route === "/api/v1/site/gallery") return send({ items: [localPhoto] });
  if (route === "/api/v1/site/photos") {
    const service = url.searchParams.get("service");
    if (!service && !city) unexpected = true;
    // Return a valid Denver example even for other filters. The site must
    // reject a mismatched feed independently of CRM-side filtering.
    return send({ items: [localPhoto] });
  }
  if (route === "/api/v1/site/jobs") {
    const example = examples.find(row => row.city === city);
    if (city && !example) return send({ city, jobs: [], popular: [], zips: [] });
    return send({
      city, jobs: services.map((path, i) => ({ path, month: "2025-0" + (i + 1), completed: true })),
      popular: [services[0], services[1]], zips: example ? [example.zip] : examples.map(row => row.zip),
    });
  }
  if (route === "/api/v1/site/reviews") {
    const shared = { approved: true, privacyReviewed: true, source: "GOOGLE", services: [] };
    return send({
      rating: 4, count: 4,
      items: [
        ...examples.map(({ city }) => ({ ...shared, city, text: "Local fixture for " + city + " only." })),
        { ...shared, text: "General fixture only.", services: [pricePage] },
        { ...shared, text: "PRIVATE-SAMPLE", name: "PRIVATE-SAMPLE" },
      ],
    });
  }
  if (route === "/api/v1/site/prices") return send({ items: [{ path: pricePage, laborCents: 12345, visible: true }] });
  if (route === "/api/v1/site/service-prices") return send({ items: [
    { key: pricePage, fromCents: 12300, unit: null, toCents: null, averageCents: 21000, minimumCents: 15000, flat: false },
  ] });
  if (route === "/api/v1/site/availability" && url.searchParams.get("days") === "14") {
    const startDate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Denver",
      year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    return send({ startDate, days: 14, busy: [], policy: {
      opensAt: 8, closesAt: 12, weekdays: [1, 2, 3, 4, 5], windowMinutes: 120,
    } });
  }
  unexpected = true;
  response.writeHead(404).end();
});

async function availablePort(server: Server) {
  await new Promise<void>(ready => server.listen(0, host, ready));
  const socket = server.address();
  if (!socket || typeof socket === "string") throw new Error("Expected local socket");
  return socket.port;
}

const fixture = "http://" + host + ":" + await availablePort(api);
const probe = createServer();
const port = await availablePort(probe);
await new Promise<void>(ready => probe.close(() => ready()));
const origin = "http://" + host + ":" + port;
const app = spawn(process.execPath, [resolve("node_modules/next/dist/bin/next"), "dev",
  "--hostname", host, "--port", String(port)], {
  stdio: ["ignore", "inherit", "inherit"],
  env: {
    PATH: process.env.PATH, HOME: process.env.HOME, NEXT_TELEMETRY_DISABLED: "1",
    NODE_ENV: "development", SITE_ENV: "staging", LEAD_MODE: "off", ANALYTICS_MODE: "off",
    SITE_EDITOR_MODE: "fixture", SITE_ADMIN_MODE: "fixture", SITE_ADMIN_ORIGIN: origin, SITE_ADMIN_GATE: "", SITE_PHOTOS: "fixture",
    SITE_DATA_DIR: await mkdtemp(resolve(tmpdir(), "site-fixture-")),
    CRM_PUBLIC_READS: "fixture", CRM_SITE_TOKEN: "", CRM_BASE_URL: fixture, NO_PROXY: host,
  },
});

async function read(path: string) {
  const { stdout } = await run("curl", ["--noproxy", host, "--fail", "--silent", "--show-error",
    "--max-time", "90", origin + path], { maxBuffer: 8 * 1024 * 1024 });
  const { found, structured } = inspectPage(path, stdout);
  assert.deepEqual(structured, [], path);
  assert.ok(!stdout.includes("PRIVATE-SAMPLE") && !stdout.includes(fixture));
  assert.ok(!stdout.includes(localPhoto.webp));
  const $ = load(stdout);
  // The static mascot is decorative (aria-hidden). Check its presence separately
  // from the customer-facing project photos and captions.
  const posters = $("main .desk-motion-fallback").length;
  $("script, style, noscript, template, [hidden], [aria-hidden=true]").remove();
  return { $, found, posters };
}

async function layout() {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    await mkdir("reports/public-blocks", { recursive: true });
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width, height: 920 } });
      await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const assertFits = async () => {
        // Deferred development styles can still be in flight at DOMContentLoaded.
        await page.waitForLoadState("load");
        const size = await page.evaluate(async () => {
          await document.fonts.ready;
          return { viewport: innerWidth, content: document.documentElement.scrollWidth };
        });
        assert.equal(size.viewport, width);
        assert.ok(size.content <= width, new URL(page.url()).pathname + ": " + size.content + "px at " + width + "px");
      };
      await page.goto(origin + examples[0]!.path, { waitUntil: "domcontentloaded" });
      const story = page.locator(".local-story");
      await story.waitFor({ state: "visible" });
      assert.ok(await story.locator("blockquote").first().isVisible());
      await assertFits();
      const bounds = await story.boundingBox();
      assert.ok(bounds);
      await page.setViewportSize({ width, height: Math.ceil(bounds.height + 330) });
      await story.screenshot({ path: "reports/public-blocks/sample-" + width + ".png" });
      await page.goto(origin + pricePage, { waitUntil: "domcontentloaded" });
      const image = page.locator("main [data-crm=photo] img");
      await image.waitFor({ state: "visible" });
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(async node => { await (node as HTMLImageElement).decode(); });
      assert.equal(await image.evaluate(node => getComputedStyle(node).objectFit), "cover");
      await assertFits();
      await page.screenshot({ path: "reports/public-blocks/photo-" + width + ".png" });
      const owner = await page.goto(origin + "/admin/", { waitUntil: "domcontentloaded" });
      assert.ok(owner?.headers()["x-robots-tag"]?.includes("noindex"));
      assert.ok(owner?.headers()["cache-control"]?.includes("no-store"));
      await page.getByRole("heading", { name: "Project photo" }).waitFor({ state: "visible" });
      await assertFits();
      assert.equal(await page.locator('input[name="approved"]').isChecked(), false);
      await page.screenshot({ path: "reports/public-blocks/desk-" + width + ".png", fullPage: true });
      await page.goto(origin + "/admin/editor/?path=" + encodeURIComponent(pricePage), { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", { name: "Page drafts" }).waitFor({ state: "visible" });
      await assertFits();
      assert.equal(await page.locator(".mobile-actions").isVisible(), false);
      assert.ok(await page.locator('input[name="title"]').inputValue());
      assert.ok(await page.locator('textarea[name="description"]').inputValue());
      assert.ok(await page.locator('input[name="h1"]').inputValue());
      assert.ok((await page.locator('input[name="question"]').count()) > 1);
      await page.screenshot({ path: "reports/public-blocks/editor-" + width + ".png", fullPage: true });
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

async function draftCheck() {
  const url = origin + "/admin/editor/?path=" + encodeURIComponent(pricePage);
  const admin = await fetch(url);
  assert.ok(admin.ok);
  assert.ok(admin.headers.get("cache-control")?.includes("no-store"));
  assert.ok(admin.headers.get("x-robots-tag")?.includes("noindex"));
  const $ = load(await admin.text());
  const form = new URLSearchParams();
  $('#draft form input, #draft form textarea').each((_, el) => {
    form.append($(el).attr("name")!, String($(el).val()));
  });
  assert.equal(form.get("path"), pricePage);
  assert.equal(form.get("version"), "0");
  const title = "PRIVATE-SAMPLE";
  form.set("title", title);
  const save = (source: string) => fetch(origin + "/api/admin/editor", {
    method: "POST", redirect: "manual", body: form,
    headers: { Origin: source, "Sec-Fetch-Site": "same-origin" },
  });
  assert.equal((await save("https://example.invalid")).status, 404);
  assert.equal((await save(origin)).status, 303);
  assert.equal((await save(origin)).status, 422);
  const draft = load(await (await fetch(url)).text());
  assert.equal(draft('#draft input[name="title"]').val(), title);
  const file = draft("#draft a[download]").attr("href");
  assert.ok(file?.startsWith("/api/admin/editor?"));
  const review = await fetch(origin + file);
  assert.ok(review.headers.get("content-disposition")?.includes("attachment"));
  assert.deepEqual(await review.json(), { path: pricePage, base: form.get("base"), changes: { title } });
  const after = await read(pricePage);
  assert.notEqual(after.$("title").text(), title);
  for (const route of ["/sitemap_index.xml", "/page-sitemap.xml"]) {
    const xml = await (await fetch(origin + route)).text();
    assert.ok(xml.includes("<loc>") && !xml.includes(title));
  }
  console.log("Private draft and export checked. Public title, HTML, schema and sitemap remain unchanged.");
}

async function slotCheck() {
  const admin = await fetch(origin + "/admin/");
  assert.ok(admin.ok);
  const before = load(await admin.text());
  assert.equal(before("#reviewed form").length, 0);
  assert.equal(before('select[name="service"] option').length, 105);
  assert.deepEqual(before('select[name="slot"] option:not([disabled])').toArray().map(el => before(el).text()),
    ["1", "2", "3", "4", "5", "6"]);
  const opt = { method: "POST", redirect: "manual" } as const;
  const url = origin + "/api/admin/photos";
  const headers = { Origin: origin, "Sec-Fetch-Site": "same-origin" };
  const flags = origin + "/api/admin/reshoots";
  const weak = new URLSearchParams({ action: "flag", path: pricePage });
  assert.equal((await fetch(flags, { ...opt, headers, body: weak })).status, 303);
  const flagged = load(await (await fetch(origin + "/admin/")).text());
  const revision = flagged('#reshoots input[name="version"]').val();
  assert.equal(revision, "1");
  weak.set("action", "resolve");
  weak.set("version", String(revision));
  assert.equal((await fetch(flags, { ...opt, headers, body: weak })).status, 303);
  const form = new FormData();
  const service = "/services/assembly-home-safety/ikea-furniture-assembly/";
  const city = "Englewood";
  const cityPath = "/handyman-englewood/";
  const hero = ".gh-englewood-hero figure img";
  // The restored A1 image is a real project, not a replaceable illustration.
  const original = (await read(cityPath)).$;
  assert.equal(original("[data-slot=photo]").length, 0);
  assert.equal(original(hero).length, 1);
  assert.equal(original(hero).attr("src"), "/wp-content/uploads/2026/11/tv-white-mantel-web-portfolio-v2-768x1024.jpg");
  assert.equal(original(hero).attr("alt"), "Wall-mounted television above a white fireplace mantel on a light-colored wall");
  const originalFigure = original(".gh-englewood-hero figure").toString();
  for (const [key, value] of Object.entries({ action: "add", kind: "project", service, city, slot: "3",
    verified: "yes", privacyReviewed: "yes" })) form.set(key, value);
  form.set("photo", new File([new Uint8Array(sample)], "fixture-only.webp", { type: "image/webp" }));
  const post = async (body: FormData) => (await fetch(url, { ...opt, headers, body })).status;
  assert.equal((await fetch(url, { ...opt, headers: { ...headers, Origin: "https://example.invalid" } })).status, 404);
  assert.equal(await post(form), 422);
  form.set("approved", "yes");
  assert.equal(await post(form), 303);
  const brand = await read(service);
  assert.equal(brand.$("[data-slot=photo] figcaption").text(), "Furniture assembly · our project");
  const cityPage = await read(cityPath);
  assert.equal(cityPage.$("figure picture.illustration").length, 0);
  assert.equal(cityPage.$(".gh-englewood-hero figure").toString(), originalFigure);
  assert.equal(cityPage.$("[data-slot=photo]").length, 1);
  assert.ok(cityPage.$("[data-slot=photo] img").attr("alt")!.includes(city));
  assert.equal((await read("/gallery/")).$("[data-slot=photo]").length, 1);
  const direct = origin + brand.$("[data-slot=photo] img").attr("src");
  const served = await fetch(direct);
  assert.ok(served.ok);
  assert.equal(served.headers.get("content-type"), "image/webp");
  assert.ok(served.headers.get("cache-control")!.includes("no-store"));
  assert.equal((await sharp(await served.arrayBuffer()).metadata()).exif, undefined);
  const after = load(await (await fetch(origin + "/admin/")).text());
  assert.equal(after('#reviewed form input[name="slot"]').val(), "3");
  const withdraw = new FormData();
  after("#reviewed form input").each((_, input) => {
    withdraw.set(after(input).attr("name")!, after(input).attr("value")!);
  });
  assert.equal(await post(withdraw), 303);
  assert.equal((await fetch(direct)).status, 404);
  assert.equal((await read(service)).$("[data-slot=photo]").length, 0);
  const withdrawn = (await read(cityPath)).$;
  assert.equal(withdrawn("[data-slot=photo]").length, 0);
  assert.equal(withdrawn(".gh-englewood-hero figure").toString(), originalFigure);
  assert.equal((await read("/gallery/")).$("[data-slot=photo]").length, 0);
  console.log("Admin fixture checks passed for review, city, furniture label, withdrawal and privacy.");
}

try {
  for (let i = 0; i < 180; i++) {
    if (app.exitCode !== null) throw new Error("Development server stopped");
    try {
      const res = await fetch(origin + "/api/lead", { signal: AbortSignal.timeout(30_000) });
      if (res.ok && (await res.json()).mode === "off") break;
    } catch { /* Wait for the development server. */ }
    if (i === 179) throw new Error("Development server unavailable");
    await pause(250);
  }
  for (const { path, city, zip } of examples) {
    const { $, found } = await read(path);
    assert.equal(found.includes("photo"), city === localPhoto.city);
    assert.ok(found.includes("reviews") && found.includes("jobs"), path);
    assert.equal($("[data-crm=jobs] li time").length, 3);
    assert.equal($("[data-crm=jobs] li a").last().text(), "Drywall Repair");
    assert.equal($("[data-crm=jobs] li time").last().text(), "January 2025");
    assert.equal($("[data-crm=reviews] blockquote").text(), "Local fixture for " + city + " only.");
    assert.equal($("[data-crm=popular] a").length, 2);
    assert.equal($("[data-crm=coverage] .area-zips").text(), zip);
    console.log("curl verified local jobs, reviews, service links and coverage", path);
  }
  const general = await read("/handyman-boulder/");
  assert.equal(general.$("[data-crm=reviews] h2").text(), "Google reviews");
  assert.ok(!general.found.includes("jobs"));
  const service = await read(pricePage);
  assert.ok(service.found.includes("price") && service.found.includes("photo"));
  assert.equal(service.posters, 0);
  assert.equal(service.$(".service-work [data-service=Team]").length, 0);
  const direct = origin + service.$("[data-crm=photo] img").attr("src");
  const bytes = await fetch(direct);
  assert.ok(bytes.ok);
  assert.equal((await sharp(await bytes.arrayBuffer()).metadata()).exif, undefined);
  assert.ok((await read("/gallery/")).found.includes("photo"));
  assert.ok(service.$("[data-crm=price]").text().includes("$123.45"));
  assert.equal(service.$("[data-crm=reviews] blockquote").first().text(), "General fixture only.");
  const directory = await read("/services/service-areas/");
  assert.equal(directory.$(".area-zips li").length, 3);
  const nested = await read("/services/service-areas/centennial/drywall-repair/");
  assert.equal(nested.$("[data-crm=reviews] h2").text(), "Reviews from Centennial");
  if (process.argv.includes("--layout")) await layout();
  localPhoto.approved = false;
  assert.equal((await fetch(direct)).status, 404);
  const reverted = await read(pricePage);
  assert.equal(reverted.found.includes("photo"), false);
  assert.equal(reverted.posters, 1);
  assert.equal(reverted.$(".service-work [data-service=Team] figcaption").text(), "Tim Golden Hands team, Denver");
  await slotCheck();
  await draftCheck();
  offline = true;
  const unavailable = await read("/handyman-parker/");
  assert.deepEqual(unavailable.found, []);
  assert.equal(unavailable.$(".local-story").length, 0);
  assert.ok(unavailable.$("main h1").text().includes("Parker"));
  assert.equal(unexpected, false);
  console.log("Public block checks passed on localhost without CRM credentials.");
} finally {
  app.kill("SIGTERM");
  api.close();
}
