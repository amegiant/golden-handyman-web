import { createServer } from "node:http";
import { readFileSync } from "node:fs";
const body = readFileSync(new URL("feed.json", import.meta.url));
createServer((q, r) => q.url.endsWith("/service-prices")
  ? r.writeHead(200, { "content-type": "application/json" }).end(body) : r.writeHead(503).end()).listen(43210, "127.0.0.1");
