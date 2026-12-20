// Serve the private A1 snapshot from disk only. No live requests, WP
// scripts, third-party embeds, contact submissions or uploads.
import { createServer } from "node:http";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { gzipSync } from "node:zlib";
import { load } from "cheerio";
import paths from "./pages.json" with { type: "json" };

const pages = process.env.PERF_SNAPSHOT_DIR ?? "";
const media = process.env.PERF_ASSET_DIR ?? "";
if (![pages, media].every(dir => isAbsolute(dir) && existsSync(dir) && !dir.startsWith(process.cwd()))) {
  throw new Error("Provide private snapshot directories outside the repository");
}
const base = "https://golden-handyman.com";
const cacheKey = (url: string) => createHash("sha256").update(url).digest("hex");
const types = new Map(Object.entries({
  css: "text/css", webp: "image/webp", jpg: "image/jpeg", jpeg: "image/jpeg", avif: "image/avif", png: "image/png",
  svg: "image/svg+xml", woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf",
}));
const policy = [
  "default-src 'none'", "img-src 'self' data:", "font-src 'self' data:", "style-src 'self' 'unsafe-inline'",
  "script-src 'none'", "connect-src 'none'", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'",
].join("; ");

function local(text: string) {
  return text.replaceAll(base + "/", "/").replaceAll("//golden-handyman.com/", "/");
}

function asset(url: URL) {
  if (url.origin !== base || !/^\/wp-(content|includes)\/[a-zA-Z0-9_./-]+$/.test(url.pathname)) return;
  const type = types.get(url.pathname.split(".").at(-1)?.toLowerCase() ?? "");
  if (!type) return;
  const key = base + url.pathname;
  const exact = join(media, cacheKey(key + url.search));
  const file = existsSync(exact) ? exact : join(media, cacheKey(key));
  if (existsSync(file)) return { file, type };
}

const documents = new Map<string, string>();
for (const path of paths) {
  const data = JSON.parse(readFileSync(join(pages, cacheKey(base + path)), "utf8"));
  if (data.finalStatus !== 200 || data.url !== base + path || !data.body) throw new Error("Incomplete A1 snapshot");
  const $ = load(local(data.body));
  $("script, iframe, object, embed, base, link:not([rel='stylesheet']), meta[http-equiv], input[type='hidden']").remove();
  $("*").each((_, el) => {
    if (!("attribs" in el)) return;
    for (const key of Object.keys(el.attribs)) if (/^on/i.test(key)) $(el).removeAttr(key);
  });
  $("img, picture source").each((_, node) => {
    const el = $(node);
    // Recover the public image when the original needed a lazy-load script.
    for (const key of ["src", "srcset"]) {
      const real = el.attr("data-" + key) ?? el.attr("data-lazy-" + key);
      if (real) el.attr(key, real);
    }
    const variants = (el.attr("srcset") ?? "").split(",").filter(candidate => {
      const url = URL.parse(candidate.trim().split(/\s+/)[0] ?? "", base);
      return url && !!asset(url);
    });
    if (variants.length) el.attr("srcset", variants.join(","));
    else el.removeAttr("srcset");
  });
  documents.set(path, $.html());
}

const misses = new Set<string>();
const server = createServer((req, res) => {
  const url = new URL(req.url ?? "/", base);
  res.setHeader("Content-Security-Policy", policy);
  res.setHeader("X-DNS-Prefetch-Control", "off");
  res.setHeader("X-Robots-Tag", "noindex");
  if (req.method !== "GET" || url.origin !== base) { res.writeHead(403).end(); return; }
  const document = documents.get(url.pathname);
  const resource = asset(url);
  if (!document && !resource) {
    if (url.pathname.startsWith("/wp-")) misses.add(cacheKey(url.pathname));
    res.writeHead(404).end();
    return;
  }
  const type = document ? "text/html; charset=utf-8" : resource!.type;
  const data = document ?? readFileSync(resource!.file);
  const payload = type === "text/css" ? local(data.toString()) : data;
  res.setHeader("Content-Type", type);
  if (type.startsWith("text/") && req.headers["accept-encoding"]?.includes("gzip")) {
    res.setHeader("Content-Encoding", "gzip");
    res.end(gzipSync(payload));
  } else res.end(payload);
});
server.listen(3102, "127.0.0.1", () => console.log("Ready for local snapshot replay"));
process.once("SIGTERM", () => {
  console.log("Distinct uncached local asset paths", misses.size);
  server.close();
});
