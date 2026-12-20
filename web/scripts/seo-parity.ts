import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { crawl, type Inventory } from "./inventory/crawl.ts";
import { parsePage } from "./inventory/parse.ts";
import { site } from "./inventory/request.ts";
import { comparePage, type Comparison, type Manifest } from "./parity/compare.ts";
import { makeReport, renderReport, type ParityReport } from "./parity/report.ts";

export function testOrigin(input: string) {
  const url = new URL(input);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash ||
      !((local && ["http:", "https:"].includes(url.protocol)) || url.origin === "https://new.golden-handyman.com")) {
    throw new Error("Use a loopback or approved staging origin without credentials");
  }
  return url.origin;
}

export async function audit(data: Inventory, target: string, media: Manifest, transport = fetch) {
  const origin = testOrigin(target);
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
    if (pages.length && origin === "https://new.golden-handyman.com") {
      await new Promise(resolve => setTimeout(resolve, 1050));
    }
    let status = 0;
    let html: string | undefined;
    try {
      const response = await transport(origin + path, {
        redirect: "manual", method: "GET", credentials: "omit", signal: AbortSignal.timeout(30_000),
        headers: { "user-agent": "GoldenHandymanParity/1.0 (read-only SEO audit)" },
      });
      status = response.status;
      if (status === 200 && /^text\/html\b/i.test(response.headers.get("content-type") ?? "")) {
        html = await response.text();
      } else {
        await response.body?.cancel();
      }
    } catch {
      // Record the failure without logging host names, HTML or request headers.
    }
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
    live: { type: "boolean" }, target: { type: "string", default: "http://127.0.0.1:3000" },
  } });
  const target = testOrigin(values.target);
  const data: Inventory = values.live ? await crawl() : JSON.parse(await readFile("inventory/live.json", "utf8"));
  const required = JSON.parse(await readFile("content/paths.json", "utf8")) as string[];
  const indexed = new Set(data.sitemapUrls);
  if (indexed.size < 181 || required.some(path => !indexed.has(site + path))) {
    throw new Error("A1 inventory does not cover all original URLs");
  }
  const media = JSON.parse(await readFile("content/media.json", "utf8"));
  const pages = await audit(data, target, media);
  const report = makeReport(pages, values.live ? "live" : "inventory");
  const directory = join("reports", "seo-parity", new Date().toISOString().replaceAll(":", "-"));
  await save(report, directory);
  console.log(JSON.stringify(report.summary));
  console.log(directory);
  if (report.summary.status !== "PASS") process.exitCode = 1;
}
