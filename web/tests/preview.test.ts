import { randomBytes, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer, request as httpRequest, type Server } from "node:http";
import { afterEach, beforeEach, expect, it } from "vitest";
import { load } from "cheerio";
import { previewServer } from "../scripts/preview/server";
import { samplePath } from "../scripts/preview/forms";
import { reviewHtml } from "../scripts/preview/html";

const password = randomBytes(24).toString("hex");
const calls: string[] = [];
const servers: Server[] = [];
let origin: string;

async function start(server: Server) {
  servers.push(server);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No test listener");
  return address.port;
}

beforeEach(async () => {
  calls.length = 0;
  const port = await start(createServer((req, res) => {
    calls.push([req.method, req.url, req.headers.cookie, req.headers.authorization].join(" "));
    if (req.url === "/about") return res.writeHead(301, { Location: "http://" + req.headers.host + "/about/" }).end();
    if (req.url === "/away/") return res.writeHead(301, { Location: "https://example.invalid/" }).end();
    res.writeHead(req.url === "/missing/" ? 404 : 200, { "Content-Type": "text/html", "Set-Cookie": "ignored=1" });
    res.end('<html><head><meta name="robots" content="index"><meta name="Googlebot" content="all"></head>' +
      '<body><main id="main">Review fixture</main></body></html>');
  }));
  origin = "http://127.0.0.1:" + await start(previewServer(Buffer.from(password), port));
});

afterEach(async () => {
  for (const server of servers.splice(0).reverse()) {
    server.close();
    server.closeAllConnections();
    await once(server, "close");
  }
});

async function request(path: string, init: RequestInit = {}) {
  const response = await fetch(origin + path, { ...init, redirect: "manual" });
  expect(response.headers.get("x-robots-tag")).toBe("noindex");
  expect(response.headers.get("cache-control")).toContain("no-store");
  return response;
}
function login(value = password, next = "/about/", source = origin) {
  return request("/preview/login", {
    method: "POST", headers: { origin: source }, body: new URLSearchParams({ password: value, next }),
  });
}
async function unlock() {
  const response = await login();
  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe("/about/");
  const header = response.headers.get("set-cookie")!;
  expect(header).toMatch(/HttpOnly; SameSite=Lax/);
  expect(header).not.toContain(password);
  return { cookie: header.split(";")[0]! };
}

it("keeps the original noindex tag on hydrated pages and removes conflicting directives", () => {
  const source = '<meta name="robots" content="index"><meta name="robots" content="noindex, nofollow">';
  const $ = load(reviewHtml(source, "/thank-you/"));
  expect($('meta[name="robots"]')).toHaveLength(1);
  expect($('meta[name="robots"]').attr("content")).toBe("noindex, nofollow");
});

it("allows a hosted proxy to rewrite Host, pins the login origin and keeps the site private", async () => {
  const host = "review.example.invalid";
  const upstream = servers[0]!.address();
  if (!upstream || typeof upstream === "string") throw new Error("Expected an HTTP port");
  const port = await start(previewServer(Buffer.from(password), upstream.port, host));
  const internal = "127.0.0.1:" + port;
  const throughProxy = (authority: string, source?: string, cookie?: string, forwarded?: string) =>
    new Promise<{ status?: number; text: string; session?: string }>((resolve, reject) => {
      const body = source && new URLSearchParams({ password, next: "/" }).toString();
      const req = httpRequest({
        hostname: "127.0.0.1", port, method: source ? "POST" : "GET", path: source ? "/preview/login" : "/",
        headers: { host: authority, accept: "text/html", ...(forwarded && { "x-forwarded-host": forwarded }),
          ...(source && { origin: source, "content-type": "application/x-www-form-urlencoded" }),
          ...(cookie && { cookie }) },
      }, res => {
        let text = "";
        res.on("data", chunk => { text += chunk; });
        res.on("end", () => resolve({ status: res.statusCode, text, session: res.headers["set-cookie"]?.[0] }));
      });
      req.on("error", reject);
      req.end(body);
    });
  for (const authority of [host, host + ":443", internal, "localhost:" + port]) {
    const page = await throughProxy(authority);
    expect(page.status).toBe(200);
    expect(page.text).toContain('name="password"');
    expect(page.text).toContain('content="noindex');
    expect(page.text).not.toContain("Review fixture");
  }
  expect((await throughProxy("unexpected.invalid")).status).toBe(400);
  expect((await throughProxy("proxy.invalid", undefined, undefined, host)).status).toBe(200);
  expect((await throughProxy(internal, "http://" + internal)).status).toBe(403);
  expect(calls).toEqual([]);
  const result = await throughProxy(internal, "https://" + host);
  expect(result.status).toBe(303);
  expect(result.session).toContain("Secure");
  const home = await throughProxy(internal, undefined, result.session!.split(";")[0]);
  expect(home.status).toBe(200);
  expect(home.text).toContain("Review fixture");
});

it("locks documents, redirects, media, API routes and discovery files before rendering", async () => {
  expect(await (await request("/robots.txt")).text()).toBe("User-agent: *\nDisallow: /\n");
  for (const path of ["/", "/about", "/about/", "/missing/", "/wp-content/sample.png", "/_next/static/a.js",
    "/api/lead", "/api/analytics", "/api/booking", "/llms.txt", "/sitemap_index.xml"]) {
    const response = await request(path, { headers: { cookie: "local-review=invalid" } });
    expect(response.status).toBe(401);
    const text = await response.text();
    expect(text).not.toContain("Review fixture");
    expect(text).toContain('name="robots" content="noindex');
  }
  expect((await request("/", { method: "HEAD" })).status).toBe(401);
  expect((await login(password, "/", "https://example.invalid")).status).toBe(403);
  expect((await login("wrong")).status).toBe(403);
  expect((await login(password, "//example.invalid/")).headers.get("location")).toBe("/");
  for (let i = 0; i < 8; i++) await login("wrong");
  expect((await login()).status).toBe(429);
  expect(calls).toEqual([]);
});

it("retains status and rewrites only local redirects, with no cookies or credentials sent to Next", async () => {
  const headers = { ...await unlock(), authorization: "unused" };
  for (const path of ["/about/", "/missing/"]) {
    const response = await request(path, { headers });
    expect(response.status).toBe(path === "/missing/" ? 404 : 200);
    expect(response.headers.get("set-cookie")).toBeNull();
    const $ = load(await response.text());
    expect($('meta[name="robots"]').length).toBe(1);
    expect($('meta[name="robots"]').attr("content")).toContain("noindex");
    expect($('meta[name="googlebot" i]').length).toBe(0);
    expect($("main").text()).toBe("Review fixture");
  }
  expect((await request("/about", { headers })).headers.get("location")).toBe("/about/");
  expect((await request("/away/", { headers })).status).toBe(502);
  expect(calls).toEqual(["GET /about/  ", "GET /missing/  ", "GET /about  ", "GET /away/  "]);
});

it("keeps all three intake flows in memory, refusing real contacts or stale slots", async () => {
  const headers = await unlock();
  const read = async (path: string) => (await request(path, { headers })).json();
  expect((await read("/api/lead")).mode).toBe("demo");
  expect(await read("/api/analytics")).toEqual({ config: null });
  expect(await read("/api/booking?path=/about/")).toEqual({ offer: null });
  const { offer } = await read("/api/booking?path=" + encodeURIComponent(samplePath));
  const { start, end } = offer.slots[0];
  const booking = { start, end, laborCents: offer.laborCents, address: "Test address",
    intent: "booking", submitPage: samplePath };
  const submit = (fields: object, source = origin) => request("/api/lead", {
    method: "POST", headers: { ...headers, origin: source, "content-type": "application/json" },
    body: JSON.stringify({ startedAt: Date.now() - 5000, externalRef: randomUUID(), email: "test@example.invalid",
      message: "Sample request", zip: "00000", reply: "Email", submitPage: "/contact/", ...fields }),
  });
  expect((await submit({}, "https://example.invalid")).status).toBe(403);
  expect((await submit({ email: "other@example.org" })).status).toBe(400);
  expect((await submit({ email: "", phone: "3035550101" })).status).toBe(400);
  expect((await submit({ ...booking, laborCents: 100 })).status).toBe(409);
  for (const fields of [{}, booking, { intent: "partner", submitPage: "/partners/", company: "Sample", properties: 3 }]) {
    const response = await submit(fields);
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ demo: true, accepted: true, queued: false });
  }
  for (const path of ["/api/admin/", "/admin/", "/%61dmin/", "/api/site/refresh", "/api/other", "/_next/image"]) {
    expect((await request(path, { headers })).status).toBe(404);
    expect((await request(path, { method: "POST", headers: { ...headers, origin } })).status).toBe(405);
  }
  expect(calls).toEqual([]);
});
