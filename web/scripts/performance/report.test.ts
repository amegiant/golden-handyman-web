import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { expect, it } from "vitest";
import paths from "./pages.json";

const command = resolve("scripts/performance/report.ts");

it("fails the CI summary for a real budget violation or an incomplete run", () => {
  const cwd = mkdtempSync(join(tmpdir(), "site-metrics-"));
  const reports = join(cwd, "reports");
  const lighthouse = join(reports, "lighthouse");
  mkdirSync(lighthouse, { recursive: true });
  const manifest: { jsonPath: string }[] = [];
  const visits: {
    path: string; inpMs: number; interactions: number; service: boolean; scriptGzipBytes: number;
  }[] = [];
  for (const path of paths) {
    for (let run = 0; run < 3; run++) {
      const jsonPath = join(lighthouse, "sample-" + manifest.length + ".json");
      manifest.push({ jsonPath });
      writeFileSync(jsonPath, JSON.stringify({
        finalDisplayedUrl: "http://127.0.0.1:3101" + path,
        lighthouseVersion: "fixture",
        configSettings: {
          formFactor: "mobile", throttlingMethod: "simulate",
          throttling: { cpuSlowdownMultiplier: 4, rttMs: 150, throughputKbps: 1638.4 },
        },
        audits: {
          "network-requests": { details: { items: [] } },
          "largest-contentful-paint": { numericValue: 1990 },
          "cumulative-layout-shift": { numericValue: 0.04 },
        },
      }));
      visits.push({ path, inpMs: 192, interactions: 10, service: path.startsWith("/services/"), scriptGzipBytes: 99000 });
    }
  }
  writeFileSync(join(lighthouse, "manifest.json"), JSON.stringify(manifest));
  const measure = () => {
    writeFileSync(join(reports, "interactions.json"), JSON.stringify(visits));
    return execFileSync(process.execPath, [command], { cwd, stdio: "pipe" }).toString();
  };
  expect(measure()).toContain("over budget 0");
  const legacy = join(reports, "legacy");
  mkdirSync(legacy);
  writeFileSync(join(legacy, "manifest.json"), JSON.stringify(manifest));
  const compare = () => execFileSync(process.execPath, [command, "--compare"], { cwd, stdio: "pipe" }).toString();
  for (const oldLcp of [1990, 2200]) {
    for (const { jsonPath } of manifest) {
      const source = readFileSync(jsonPath, "utf8").replace(":3101/", ":3102/").replace("1990", String(oldLcp));
      writeFileSync(jsonPath.replace(lighthouse, legacy), source);
    }
    if (oldLcp === 1990) expect(compare).toThrow();
    else expect(compare()).toContain("Lower median LCP than the offline snapshot 10");
  }
  visits[0]!.inpMs = visits[1]!.inpMs = 208;
  expect(measure).toThrow();
  visits[0]!.inpMs = visits[1]!.inpMs = 192;
  visits[9]!.scriptGzipBytes = 100001;
  expect(measure).toThrow();
  visits[9]!.scriptGzipBytes = 99000;
  visits.pop();
  expect(measure).toThrow();
});
