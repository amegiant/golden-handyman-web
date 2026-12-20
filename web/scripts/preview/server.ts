import { createServer, type IncomingMessage } from "node:http";
import { Readable } from "node:stream";
import { promisify } from "node:util";
import { gzip } from "node:zlib";
import { receive, reply } from "../../src/server/leads/http.ts";
import { demoIntake } from "../../src/server/leads/runtime.ts";
import { access } from "./access.ts";
import { loginPage, reviewHtml } from "./html.ts";
import { sampleOffer } from "./forms.ts";

const zip = promisify(gzip);
const html = "text/html; charset=utf-8";
const policy = [
  "default-src 'self'", "img-src 'self' data: blob:", "connect-src 'self' blob:",
  "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'", "worker-src 'self' blob:",
  "object-src 'none'", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'",
].join("; ");

function submission(req: IncomingMessage, origin: string) {
  const headers = new Headers({ origin });
  for (const key of ["content-type", "content-length"] as const) {
    const value = req.headers[key];
    if (value) headers.set(key, value);
  }
  const init = { method: "POST", headers, duplex: "half", body: Readable.toWeb(req) as ReadableStream<Uint8Array> };
  return new Request(origin + "/api/lead", init);
}

// The hosted proxy may send its own socket authority instead of the public
// hostname. Never derive a public origin, redirect or upstream from headers.
function acceptsHost(req: IncomingMessage, host?: string) {
  const port = req.socket.localPort;
  const authority = req.headers.host?.toLowerCase();
  if (!host) return authority === "127.0.0.1:" + port;
  if (!authority) return false;
  if (authority === host || authority === host + ":443" || authority === host + ":" + port) return true;
  if (req.headers["x-forwarded-host"] === host) return true;
  const local = req.socket.localAddress?.replace(/^::ffff:/, "");
  return ["localhost", "127.0.0.1", "[::1]", "0.0.0.0", local].some(name =>
    name && (authority === name || authority === name + ":" + port));
}

export function previewServer(password: Buffer, upstreamPort: number, host?: string) {
  if (host && (!/^[a-z0-9.-]+$/.test(host) || new URL("https://" + host).hostname !== host)) {
    throw new Error("Use the exact hosted preview hostname");
  }
  const upstream = "http://127.0.0.1:" + upstreamPort;
  const accounts = access(password, !!host);
  const intake = { ...demoIntake(), offer: async (path: string) => sampleOffer(path) };
  const server = createServer(async (req, res) => {
    res.setHeader("X-Robots-Tag", "noindex");
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("Content-Security-Policy", policy);
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "same-origin");
    const send = (status: number, body: string | Buffer = "", mime = "text/plain; charset=utf-8") => {
      res.writeHead(status, { "Content-Type": mime });
      res.end(req.method === "HEAD" ? undefined : body);
    };
    try {
      const raw = req.url ?? "";
      const local = "127.0.0.1:" + req.socket.localPort;
      const origin = host ? "https://" + host : "http://" + local;
      if (!acceptsHost(req, host) || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
        return send(400);
      }
      const { pathname, search, searchParams } = new URL(raw, origin);
      const read = req.method === "GET" || req.method === "HEAD";
      if (read && pathname === "/robots.txt") return send(200, "User-agent: *\nDisallow: /\n");
      if (!read && req.method !== "POST") return send(405);
      if (!read && req.headers.origin !== origin) return send(403);
      if (!read && pathname === "/preview/login") {
        const result = await accounts.login(req);
        if (result.status === 303) {
          res.setHeader("Set-Cookie", result.cookie);
          res.setHeader("Location", result.next);
          return send(303);
        }
        if (result.status === 429) res.setHeader("Retry-After", "60");
        return send(result.status, loginPage(result.next ?? "/", result.status), html);
      }
      if (!accounts.authorized(req.headers.cookie)) {
        // Some hosted browsers replace an HTTP 401 with their own error
        // screen. Only a navigation gets the standalone login document.
        const navigation = host && read && req.headers.accept?.includes("text/html") &&
          !/^\/(?:api|_next|wp-content)\//.test(pathname);
        return send(navigation ? 200 : 401, loginPage(pathname), html);
      }

      // All POSTs terminate here. The renderer receives anonymous GETs only.
      if (pathname === "/api/lead") {
        const result = read ? reply({ mode: "demo", startedAt: Date.now() }) :
          await receive(submission(req, origin), intake);
        return send(result.status, await result.text(), "application/json");
      }
      if (!read) return send(405);
      if (pathname === "/api/analytics") return send(200, JSON.stringify({ config: null }), "application/json");
      if (pathname === "/api/booking") {
        const offer = sampleOffer(searchParams.get("path") ?? "") ?? null;
        return send(200, JSON.stringify({ offer }), "application/json");
      }
      if (/^\/(?:api|admin|preview)(?:\/|$)/i.test(pathname) || /^\/_next\/(?!static\/)/.test(pathname) ||
          pathname.startsWith("//") || /%(?:2f|5c|25)/i.test(pathname) || /^\/[^/]*%/.test(pathname)) return send(404);

      const response = await fetch(upstream + pathname + search, {
        redirect: "manual", headers: { "accept-encoding": "identity" }, signal: AbortSignal.timeout(25_000),
      });
      const redirect = response.headers.get("location");
      if (redirect) {
        await response.body?.cancel();
        const target = new URL(redirect, upstream);
        if (target.origin !== upstream || target.pathname.startsWith("//")) return send(502);
        res.setHeader("Location", target.pathname + target.search + target.hash);
        return send(response.status);
      }
      const type = response.headers.get("content-type") ?? "application/octet-stream";
      let body = type.startsWith("text/html") ? Buffer.from(reviewHtml(await response.text(), pathname)) :
        Buffer.from(await response.arrayBuffer());
      if (body.length > 1024 && /^(?:text\/|application\/(?:javascript|json|xml))/.test(type) &&
          /\bgzip\b/.test(req.headers["accept-encoding"] ?? "")) {
        body = await zip(body);
        res.setHeader("Content-Encoding", "gzip");
      }
      return send(response.status, body, type);
    } catch {
      if (!res.headersSent) send(503, "Preview temporarily unavailable.");
    }
  });
  server.on("close", () => intake.queue.close());
  return server;
}
