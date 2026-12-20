import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { crawl, type Inventory } from "./inventory/crawl.ts";
import { parsePage } from "./inventory/parse.ts";
import { site } from "./inventory/request.ts";
import { comparePage, type Comparison, type Manifest } from "./parity/compare.ts";
import { makeReport, renderReport, type ParityReport } from "./parity/report.ts";
import { createProbe, reader, expectations } from "./parity/probe.ts";

export function testOrigin(input: string, production = false) {
  const url = new URL(input);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      !((local && ["http:", "https:"].includes(url.protocol)) || url.origin === (production ? site : "https://new.golden-handyman.com"))) {
    throw new Error("Use a loopback or matching approved site origin without credentials");
  }
  return url.origin;
}

export async function audit(data: Inventory, target: string, media: Manifest, transport = fetch,
  options: { production?: boolean; probe?: ReturnType<typeof createProbe> } = {}) {
  const origin = testOrigin(target, options.production);
  const read = options.probe?.read ?? reader(origin, transport);
  const pages: Comparison[] = [];
  const byUrl = new Map(data.pages.map(page => [page.url, page]));
  const urls = new Set(data.sitemapUrls);
  if (!urls.size || urls.size !== data.sitemapUrls.length) throw new Error("Empty or repeated sitemap entries");
  for (const url of urls) {
    const known = byUrl.get(url);
    const path = new URL(url).pathname;
    if (!known || !/^\/(?:[a-z0-9-]+\/)*$/.test(path) || site + path !== url) {
      throw new Error("Missing or unexpected source URL");
    }
    const response = await read(path);
    options.probe?.record(path, response);
    const { status, html } = response;
    // Resolve relative links at the canonical production address. Do not
    // rewrite metadata to disguise a staging canonical or share URL.
    pages.push(comparePage(known, status, html ? parsePage(html, url) : null, media));
  }
  return pages;
}

export async function save(report: ParityReport, directory: string) {
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const files = [["json", JSON.stringify(report, null, 2) + "\n"], ["html", renderReport(report)]] as const;
  for (const [extension, data] of files) {
    await writeFile(join(directory, "seo-parity." + extension), data, { mode: 0o600, flag: "wx" });
  }
}

if (import.meta.main) {
  const { values } = parseArgs({ options: {
    production: { type: "boolean", default: false },
    expected: { type: "string" }, counters: { type: "string" },
    live: { type: "boolean" }, target: { type: "string", default: "http://127.0.0.1:3000" },
  } });
  const target = testOrigin(values.target, values.production);
  if (target === site && values.live) throw new Error("Use the pre-launch inventory for production comparisons");
  const data: Inventory = values.live ? await crawl() : JSON.parse(await readFile("inventory/live.json", "utf8"));
  const required = JSON.parse(await readFile("content/paths.json", "utf8")) as string[];
  const indexed = new Set(data.sitemapUrls);
  if (indexed.size < 181 || required.some(path => !indexed.has(site + path))) {
    throw new Error("A1 inventory does not cover all original URLs");
  }
  const media = JSON.parse(await readFile("content/media.json", "utf8"));
  const paths = [...required, "/partners/"];
  if (indexed.size !== required.length || !required.every(path => path.endsWith("/"))) {
    throw new Error("Confirm sitemap coverage and the A1 trailing slash convention");
  }
  const expected = values.expected ? expectations(JSON.parse(await readFile(values.expected, "utf8")), paths) : {};
  const counters = values.counters ? JSON.parse(await readFile(values.counters, "utf8")) : undefined;
  const probe = createProbe(target, values.production, reader(target));
  const pages = await audit(data, target, media, fetch, { production: values.production, probe });
  const checks = await probe.finish(paths, expected, counters);
  const report = makeReport(pages, values.live ? "live" : "inventory", checks);
  const directory = join("reports", "seo-parity", new Date().toISOString().replaceAll(":", "-"));
  await save(report, directory);
  console.log(JSON.stringify(report.summary));
  for (const check of checks) console.log(check.status, check.title, check.paths.length);
  console.log(directory);
  if (report.summary.status !== "PASS") process.exitCode = 1;
}
