import { spawn } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { createInterface } from "node:readline";
import { readPassword } from "./preview/access.ts";
import { previewServer } from "./preview/server.ts";

const port = Number(process.env.PORT ?? 3000);
const host = process.env.CODEX_PREVIEW_HOST;
const innerPort = 3300;
if (!Number.isInteger(port) || port < 1024 || port > 65535 || port === innerPort) throw new Error("Invalid preview port");
if (process.env.SITE_ENV !== "staging" || readdirSync(".").some(file => file.startsWith(".env") && file !== ".env.example")) {
  throw new Error("Use an isolated staging checkout without environment files");
}
type Rule = { source: string; headers: { key: string; value: string }[] };
const routes = JSON.parse(readFileSync(".next/routes-manifest.json", "utf8"));
if (!routes.headers.some((rule: Rule) => rule.source === "/:path*" &&
    rule.headers.some(h => h.key.toLowerCase() === "x-robots-tag" && h.value === "noindex"))) {
  throw new Error("The private viewer requires a staging build");
}
const viewer = previewServer(readPassword(process.env.PREVIEW_PASSWORD_FILE), innerPort, host);
// Never pass the shell environment, review password, login cookies or any
// production integration settings to the local application.
const app = spawn(process.execPath, ["scripts/start.ts", "--port", String(innerPort)], {
  env: {
    NODE_ENV: "production", SITE_ENV: "staging", NEXT_TELEMETRY_DISABLED: "1",
    LISTEN_HOST: "127.0.0.1", LEAD_MODE: "off", CRM_PUBLIC_READS: "off",
    ANALYTICS_MODE: "off", SITE_ADMIN_MODE: "off", SITE_PHOTOS: "off",
  },
  stdio: ["ignore", "pipe", "ignore"],
});

let closing = false;
function stop(failed = false) {
  if (closing) return;
  closing = true;
  if (failed) {
    console.error("Private preview stopped. Check the staging build and ports.");
    process.exitCode = 1;
  }
  if (viewer.listening) viewer.close();
  app.kill("SIGTERM");
}
const timeout = setTimeout(() => stop(true), 60_000).unref();
createInterface({ input: app.stdout }).on("line", line => {
  if (!closing && line === "Ready in production mode on port " + innerPort) {
    clearTimeout(timeout);
    viewer.listen(port, host ? "0.0.0.0" : "127.0.0.1", () => console.log("Private preview ready on port " + port));
  }
});
app.once("error", () => stop(true));
app.once("exit", () => stop(true));
viewer.once("error", () => stop(true));
process.once("SIGINT", () => stop());
process.once("SIGTERM", () => stop());
