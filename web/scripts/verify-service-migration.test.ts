import { expect, it } from "vitest";
import { checkRoute, migrationRoutes, productionOrigin, type Route } from "./verify-service-migration.ts";
import { site } from "./inventory/request.ts";

const page: Route = { path: "/services/drywall-repair/", status: 200 };
const redirect: Route = { path: "/services/service-areas/greenwood-village/drywall-repair/", status: 301, target: page.path };
const gone: Route = { path: "/services/service-areas/centennial/tile-installation/", status: 410 };
const html = '<link rel="canonical" href="' + site + page.path + '"><main><h1>Drywall repair</h1></main>';
const reply = (body: string, status = 200, headers: Record<string, string> = {}) =>
  async () => new Response(body, { status, headers: { "content-type": "text/html", ...headers } });

it("includes all historical service routes, unique destinations and active Centennial pages", () => {
  const cases = migrationRoutes();
  expect(cases.filter(row => row.status === 301)).toHaveLength(140);
  expect(cases.filter(row => row.status === 410)).toHaveLength(2);
  expect(cases.filter(row => row.status === 200)).toHaveLength(81);
  expect(cases.some(row => row.path === "/services/service-areas/centennial/drywall-repair/" && row.status === 200)).toBe(true);
});

it("requires an explicit public flag or a local port", () => {
  expect(productionOrigin("--local-port=3000")).toBe("http://127.0.0.1:3000");
  expect(productionOrigin("--public")).toBe(site);
  for (const arg of [undefined, "--local-port=0", "--local-port=65536", "https://other.invalid"]) {
    expect(() => productionOrigin(arg)).toThrow();
  }
});

it("reads one exact response and rejects redirect chains, wrong hosts and accidental 404s", async () => {
  expect(await checkRoute(redirect, site, async (url, options) => {
    expect(url).toBe(site + redirect.path);
    expect(options?.method).toBe("GET");
    expect(options?.redirect).toBe("manual");
    return new Response(null, { status: 301, headers: { location: page.path } });
  })).toBeUndefined();
  for (const location of ["/", "", "https://other.invalid" + page.path, page.path + "?ref=wrong"]) {
    expect(await checkRoute(redirect, site, reply("", 301, { location }))).toBeTruthy();
  }
  expect(await checkRoute(redirect, site, reply("", 404))).toContain("404");
  expect(await checkRoute(gone, site, reply("", 410, { "x-robots-tag": "noindex" }))).toBeUndefined();
  expect(await checkRoute(gone, site, reply("", 410))).toBeTruthy();
});

it("checks indexability on the destination and stops on rate limits and service errors", async () => {
  expect(await checkRoute(page, site, reply(html))).toBeUndefined();
  for (const body of [html.replace(site, ""), html.replace("h1", "h2"),
    '<meta name="googlebot" content="noindex">' + html, '<meta name="robots" content="none">' + html]) {
    expect(await checkRoute(page, site, reply(body))).toBeTruthy();
  }
  expect(await checkRoute(page, site, reply(html, 200, { "x-robots-tag": "noindex" }))).toBeTruthy();
  for (const code of [429, 503]) {
    await expect(checkRoute(page, site, reply("", code))).rejects.toThrow(String(code));
  }
});
