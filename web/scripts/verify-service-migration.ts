import { setTimeout as pause } from "node:timers/promises";
import { load } from "cheerio";
import paths from "../content/paths.json" with { type: "json" };
import rules from "../redirects.json" with { type: "json" };
import { site } from "./inventory/request.ts";

export type Route = { path: string; status: 200 | 301 | 410; target?: string };

// The new sitemap alone cannot tell us that a WordPress URL disappeared.
export function migrationRoutes() {
  const routes: Route[] = [];
  const live = new Set(paths.filter(path => path.startsWith("/services/service-areas/centennial/")));
  for (const [path, target] of Object.entries(rules.paths)) {
    if (!path.startsWith("/services/") || !target) continue;
    if (!paths.includes(target)) throw new Error("Missing destination for " + path);
    routes.push({ path, status: 301, target });
    live.add(target);
  }
  for (const path of rules.gone) routes.push({ path, status: 410 });
  for (const path of live) routes.push({ path, status: 200 });
  if (!routes.length || new Set(routes.map(row => row.path)).size !== routes.length) {
    throw new Error("Empty or conflicting migration map");
  }
  return routes;
}

export function productionOrigin(arg: string | undefined) {
  if (arg === "--public") return site;
  const port = /^--local-port=(\d{1,5})$/.exec(arg ?? "")?.[1];
  if (!port || Number(port) < 1 || Number(port) > 65535) {
    throw new Error("Choose --local-port=PORT on a production-mode build or --public on the live site");
  }
  return "http://127.0.0.1:" + port;
}

export async function checkRoute(row: Route, origin: string, transport = fetch) {
  if (!/^\/(?:[a-z0-9-]+\/)+$/.test(row.path)) throw new Error("Unexpected path");
  const url = origin + row.path;
  const res = await transport(url, {
    method: "GET", redirect: "manual", signal: AbortSignal.timeout(15000),
    headers: { "User-Agent": "GoldenHandymanInventory/1.0 (read-only SEO audit)" },
  });
  try {
    if (res.status === 429 || res.status >= 500) throw new Error("Stopped after HTTP " + res.status + " on " + row.path);
    if (res.status !== row.status) return "expected " + row.status + ", got " + res.status;
    const location = res.headers.get("location");
    if (row.status === 301) {
      if (!location || new URL(location, url).href !== origin + row.target) return "wrong 301 destination";
      return;
    }
    if (location) return "unexpected Location";
    const robots = res.headers.get("x-robots-tag") ?? "";
    if (row.status === 410) return /\bnoindex\b/i.test(robots) ? undefined : "missing noindex on retired URL";
    if (!res.headers.get("content-type")?.includes("text/html")) return "expected HTML";
    const $ = load(await res.text());
    const canonical = $('link[rel="canonical"]');
    if (canonical.length !== 1 || canonical.attr("href") !== site + row.path) return "incorrect canonical";
    const directives = $('meta[name="robots" i], meta[name="googlebot" i]').map((_, node) => $(node).attr("content")).get();
    if (/\b(noindex|none)\b/i.test([robots, ...directives].join(","))) return "indexing blocked";
    if ($("main h1").length !== 1 || !$("main h1").text().trim()) return "expected a single main heading";
  } finally {
    if (!res.bodyUsed) await res.body?.cancel();
  }
}

if (import.meta.main) {
  const origin = productionOrigin(process.argv[2]);
  const routes = migrationRoutes();
  let failures = 0;
  for (const row of routes) {
    const problem = await checkRoute(row, origin);
    if (problem) {
      console.error(row.path, problem);
      failures++;
    }
    if (origin === site) await pause(650);
  }
  console.log("Checked", routes.length, "service URLs on", origin, "failures", failures);
  if (failures) process.exitCode = 1;
}
