import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFileSync } from "node:fs";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
import next from "next";
import { publicDocument, publicPath, type Assets } from "./performance/document.ts";

const zip = promisify(gzip);
const hostname = process.env.LISTEN_HOST === "0.0.0.0" ? "0.0.0.0" : "127.0.0.1";
const flag = process.argv.indexOf("--port");
const port = Number(flag === -1 ? process.env.PORT || 3000 : process.argv[flag + 1]);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid port");
const paths = new Set<string>(JSON.parse(readFileSync("content/paths.json", "utf8")));
paths.add("/partners/");
const assets: Assets = JSON.parse(readFileSync(".enhance/assets.json", "utf8"));
// Next normalizes 127.0.0.1 to localhost in Proxy URLs. Match that origin
// so a local 404 rewrite stays in-process after TLS termination. The HTTP
// listener still binds to the configured address.
const routingHost = hostname === "127.0.0.1" ? "localhost" : hostname;
const app = next({ dev: false, hostname: routingHost, port });
await app.prepare();
const handle = app.getRequestHandler();

// Keep Next's App Router, ISR and header rules. Ask it for anonymous public
// HTML over a private loopback listener. Never forward cookies, queries,
// form payloads, host headers or client credentials to this listener.
const renderer = createServer((req, res) => {
  if (req.method !== "GET" || !paths.has(req.url ?? "")) {
    res.writeHead(404).end();
    return;
  }
  void handle(req, res);
});
await new Promise<void>(resolve => renderer.listen(0, "127.0.0.1", resolve));
const address = renderer.address();
if (!address || typeof address === "string") throw new Error("No local HTML renderer");
const origin = "http://127.0.0.1:" + address.port;

async function documentResponse(req: IncomingMessage, res: ServerResponse, path: string) {
  const response = await fetch(origin + path, {
    redirect: "error", headers: { "accept-encoding": "identity" }, signal: AbortSignal.timeout(20_000),
  });
  if (response.status !== 200 || !response.headers.get("content-type")?.startsWith("text/html")) {
    await response.body?.cancel();
    throw new Error("Unexpected public document response");
  }
  const html = publicDocument(await response.text(), assets);
  const gzip = (req.headers["accept-encoding"] ?? "").split(",").some(value => /^\s*gzip\s*$/.test(value));
  const body = gzip ? await zip(html) : Buffer.from(html);
  for (const key of ["content-type", "content-language", "cache-control", "x-robots-tag", "content-security-policy", "referrer-policy"]) {
    const value = response.headers.get(key);
    if (value) res.setHeader(key, value);
  }
  if (gzip) res.setHeader("Content-Encoding", "gzip");
  res.setHeader("Vary", "Accept-Encoding, RSC, Next-Router-Prefetch");
  res.setHeader("Content-Length", body.length);
  res.end(req.method === "HEAD" ? undefined : body);
}

const server = createServer(async (req, res) => {
  try {
    const path = publicPath(req.url ?? "", paths);
    if (path && (req.method === "GET" || req.method === "HEAD") && !req.headers.rsc &&
        !req.headers["next-router-prefetch"]) {
      await documentResponse(req, res, path);
    } else {
      await handle(req, res);
    }
  } catch {
    if (!res.headersSent) res.writeHead(503, { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" });
    res.end("Temporarily unavailable");
  }
});
server.listen(port, hostname, () => console.log("Ready in production mode on port " + port));

// The owner publishes page edits in the CRM. Nothing outside can reach the
// refresh route, so this server asks for changes itself.
const refreshSecret = process.env.SITE_REFRESH_SECRET ?? "";
const checkEdits = process.env.CRM_PUBLIC_READS === "enabled" && refreshSecret.length >= 32 ? setInterval(() => {
  void fetch("http://127.0.0.1:" + port + "/api/site/refresh?feed=pages", {
    method: "POST", headers: { "x-site-refresh": refreshSecret }, signal: AbortSignal.timeout(10_000),
  }).then(response => response.body?.cancel()).catch(() => undefined);
}, 20_000) : undefined;

let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  clearInterval(checkEdits);
  await new Promise<void>(resolve => server.close(() => resolve()));
  await new Promise<void>(resolve => renderer.close(() => resolve()));
  await app.close();
}
process.once("SIGTERM", close);
process.once("SIGINT", close);
