import { execFile } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { promisify } from "node:util";
import { expect, it } from "vitest";

const entry = resolve("scripts/container.ts");
const execute = promisify(execFile);

function entryPoint(built: string, env: Record<string, string>) {
  const cwd = mkdtempSync(join(tmpdir(), "web-container-test-"));
  mkdirSync(join(cwd, ".next"));
  writeFileSync(join(cwd, ".next/site-environment"), built);
  return execute(process.execPath, [entry, "health"], {
    cwd, env: { NODE_ENV: "test", SITE_ENV: built, ...env }, timeout: 12_000,
  });
}

it("rejects a wrong image tag and external preview integrations before startup", async () => {
  for (const [built, mode] of [["production", "staging"], ["staging", "production"], ["unknown", "unknown"]] as const) {
    await expect(entryPoint(built, { SITE_ENV: mode })).rejects.toThrow(/must match/);
  }
  for (const name of ["CRM_PUBLIC_READS", "LEAD_MODE", "ANALYTICS_MODE", "SITE_ADMIN_MODE", "SITE_PHOTOS"]) {
    await expect(entryPoint("staging", { [name]: "enabled" })).rejects.toThrow(/disabled/);
  }
}, 30_000);

it("requires usable HTML and the exact indexing policy for the running image", async () => {
  let header = true;
  let html = '<main id="main"></main>';
  const server = createServer((_, res) => {
    res.setHeader("content-type", "text/html");
    if (header) res.setHeader("x-robots-tag", "noindex");
    res.end(html);
  });
  await new Promise<void>(ready => server.listen(0, "127.0.0.1", ready));
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected loopback");
    const options = { PORT: String(address.port) };
    await expect(entryPoint("staging", options)).resolves.toHaveProperty("stdout", "");
    await expect(entryPoint("production", options)).rejects.toHaveProperty("code", 1);
    header = false;
    await expect(entryPoint("staging", options)).rejects.toHaveProperty("code", 1);
    await expect(entryPoint("production", options)).resolves.toHaveProperty("stdout", "");
    html = "<p>Incomplete render</p>";
    await expect(entryPoint("production", options)).rejects.toHaveProperty("code", 1);
  } finally {
    server.close();
  }
}, 30_000);
