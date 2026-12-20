// Offline contract check. Only a development server can use these examples.
// Do not put this file, fixture captures or fixture responses in an image.
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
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
    CRM_PUBLIC_READS: "fixture", CRM_SITE_TOKEN: "", CRM_BASE_URL: fixture, NO_PROXY: host,
  },
});

async function read(path: string) {
  const { stdout } = await run("curl", ["--noproxy", host, "--fail", "--silent", "--show-error",
    "--max-time", "90", origin + path], { maxBuffer: 8 * 1024 * 1024 });
  const { found, structured } = inspectPage(path, stdout);
  assert.deepEqual(structured, [], path);
  assert.ok(!stdout.includes("PRIVATE-SAMPLE") && !stdout.includes(fixture));
  const $ = load(stdout);
  $("script, style, noscript, template, [hidden], [aria-hidden=true]").remove();
  return { $, found };
}

async function layout() {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
  try {
    await mkdir("reports/public-blocks", { recursive: true });
    for (const width of [390, 1440]) {
      const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width, height: 920 } });
      await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      await page.goto(origin + examples[0]!.path, { waitUntil: "domcontentloaded" });
      const story = page.locator(".local-story");
      await story.waitFor({ state: "visible" });
      assert.ok(await story.locator("blockquote").first().isVisible());
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const bounds = await story.boundingBox();
      assert.ok(bounds);
      await page.setViewportSize({ width, height: Math.ceil(bounds.height + 330) });
      await story.screenshot({ path: "reports/public-blocks/sample-" + width + ".png" });
      await page.close();
    }
  } finally {
    await browser.close();
  }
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
  assert.ok(service.found.includes("price"));
  assert.ok(service.$("[data-crm=price]").text().includes("$123.45"));
  assert.equal(service.$("[data-crm=reviews] blockquote").first().text(), "General fixture only.");
  const directory = await read("/services/service-areas/");
  assert.equal(directory.$(".area-zips li").length, 3);
  const nested = await read("/services/service-areas/centennial/drywall-repair/");
  assert.equal(nested.$("[data-crm=reviews] h2").text(), "Reviews from Centennial");
  if (process.argv.includes("--layout")) await layout();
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
