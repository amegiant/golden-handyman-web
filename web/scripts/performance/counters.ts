// This lab is not in the runtime image. Only local scripts are executable.
// The measured page still has to consent, start the real site integration,
// queue its events and load four async scripts. No provider receives data.
import { createServer } from "node:http";
import { gzipSync } from "node:zlib";
import { setTimeout as pause } from "node:timers/promises";
import { readFileSync } from "node:fs";

const loopback = "http://127.0.0.1:3104";
const backend = "http://127.0.0.1:3105";
process.env.LEAD_MODE = "";
process.env.ANALYTICS_MODE = "";
process.env.CRM_PUBLIC_READS = "";
process.env.LISTEN_HOST = "127.0.0.1";
process.env.PORT = "3105";
await import("../start.ts");
for (let i = 0; i < 100; i++) {
  try {
    const response = await fetch(backend + "/api/lead");
    await response.text();
    if (response.ok) break;
  } catch { /* Wait for the private listener. */ }
  if (i === 99) throw new Error("Local site unavailable");
  await pause(100);
}

const entry = JSON.parse(readFileSync(".enhance/assets.json", "utf8")).entry;
const config = {
  mode: "enabled", enhanced: false, ga: "G-FIXTURE", gtm: "GTM-FIXTURE", ads: "AW-00000",
  lead: "fixture", call: "fixture", appointment: "fixture", pixel: "00000", clarity: "fixture",
};
const tags = new Map<string, readonly [string, string]>([
  ["/__lab/google/gtm.js", ["gtm", 'window.dataLayer?.some(item=>item.event==="gtm.js")']],
  ["/__lab/google/gtag/js", ["gtag", '[window.dataLayer?.some(item=>item[1]==="G-FIXTURE"),window.dataLayer?.some(item=>item[1]==="AW-00000")].every(Boolean)']],
  ["/__lab/meta/en_US/fbevents.js", ["pixel", 'window.fbq?.queue?.some(item=>item[0]==="init")']],
  ["/__lab/clarity/tag/fixture", ["clarity", 'window.clarity?.q?.some(item=>item[0]==="consentv2")']],
] as const);
const policy = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; " +
  "img-src 'self' data:; connect-src 'self'; form-action 'none'; object-src 'none'; base-uri 'none'";

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "", loopback);
    if (url.origin !== loopback || req.method !== "GET" || !/^\/(?!\/)/.test(url.pathname)) {
      res.writeHead(403).end();
      return;
    }
    res.setHeader("Content-Security-Policy", policy);
    res.setHeader("X-DNS-Prefetch-Control", "off");
    res.setHeader("X-Robots-Tag", "noindex");
    res.setHeader("Cache-Control", "no-store");
    let data: Buffer;
    let mime: string;
    const tag = tags.get(url.pathname);
    if (url.pathname === "/api/analytics") {
      mime = "application/json";
      data = Buffer.from(JSON.stringify({ config }));
    } else if (tag) {
      mime = "text/javascript";
      data = Buffer.from('if(' + tag[1] + '){(window.labCounters ??= []).push("' + tag[0] + '")}');
    } else {
      const response = await fetch(backend + url.pathname + url.search, {
        redirect: "error", headers: { "accept-encoding": "identity" }, signal: AbortSignal.timeout(20_000),
      });
      res.statusCode = response.status;
      mime = response.headers.get("content-type") ?? "application/octet-stream";
      data = Buffer.from(await response.arrayBuffer());
      if (url.pathname.startsWith("/enhance/") && url.pathname.endsWith(".js")) {
        const seed = url.pathname === entry ? 'localStorage.setItem("gh-measurement-v1","allowed");\n' : "";
        data = Buffer.from(seed + data.toString()
          .replaceAll("https://www.googletagmanager.com/", "/__lab/google/")
          .replaceAll("https://connect.facebook.net/", "/__lab/meta/")
          .replaceAll("https://www.clarity.ms/", "/__lab/clarity/"));
      }
    }
    res.setHeader("Content-Type", mime);
    if (/text|javascript|json/.test(mime) && req.headers["accept-encoding"]?.includes("gzip")) {
      res.setHeader("Content-Encoding", "gzip");
      data = gzipSync(data);
    }
    res.setHeader("Content-Length", data.length);
    res.end(data);
  } catch { res.writeHead(503).end(); }
});
server.listen(3104, "127.0.0.1", () => console.log("Ready for local counters"));
for (const signal of ["SIGTERM", "SIGINT"] as const) process.once(signal, () => server.close());
