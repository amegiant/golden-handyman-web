import { basename, join } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
import { median, violations } from "./limits.ts";
import paths from "./pages.json" with { type: "json" };

type InteractionSample = {
  path: string; loadedTags?: number; service: boolean; inpMs: number; scriptGzipBytes: number; interactions: number;
};
type LabSample = { path: string; lcpMs: number; cls: number; version: string };

async function json(file: string) {
  return JSON.parse(await readFile(file, "utf8"));
}

async function readLab(directory: string, port: number): Promise<LabSample[]> {
  const index: { jsonPath: string }[] = await json(join(directory, "manifest.json"));
  if (index.length !== paths.length * 3 || new Set(index.map(entry => basename(entry.jsonPath))).size !== index.length) {
    throw new Error("Expected three independent Lighthouse reports per page");
  }
  const rows = [];
  for (const entry of index) {
    // Never copy report HTML, screenshots, request bodies or network logs.
    const report = await json(join(directory, basename(entry.jsonPath)));
    const url = new URL(report.finalDisplayedUrl);
    const settings = report.configSettings;
    if (url.origin !== "http://127.0.0.1:" + port || url.search || url.hash ||
        !paths.includes(url.pathname) || !report.lighthouseVersion || report.runtimeError || settings.formFactor !== "mobile" ||
        settings.throttlingMethod !== "simulate" || settings.throttling?.cpuSlowdownMultiplier !== 4 ||
        settings.throttling?.rttMs !== 150 || settings.throttling?.throughputKbps !== 1638.4) {
      throw new Error("Unexpected measurement profile or failed navigation");
    }
    const requests = report.audits["network-requests"].details.items;
    type RequestRecord = {
      url: string; resourceType: string; statusCode: number; transferSize: number; protocol: string;
    };
    if (port === 3104) {
      const tags = requests.filter((request: RequestRecord) => request.resourceType === "Script" &&
        request.statusCode === 200 && request.url.startsWith(url.origin + "/__lab/"));
      if (new Set(tags.map((tag: RequestRecord) => new URL(tag.url).pathname)).size !== 4) {
        throw new Error("Expected four local counter scripts per page");
      }
    }
    if (requests.some((request: RequestRecord) => {
      if (port === 3102 && request.resourceType === "Script") return true;
      if (!request.url.startsWith("http") || new URL(request.url).origin === url.origin) return false;
      // Chrome reports CSP-blocked images and fonts as synthetic records.
      const blocked = request.statusCode === -1 && request.transferSize === 0 && request.protocol === "";
      return port !== 3102 || !blocked;
    })) {
      throw new Error("Unexpected external request or executable legacy script");
    }
    rows.push({
      path: url.pathname,
      lcpMs: report.audits["largest-contentful-paint"].numericValue,
      cls: report.audits["cumulative-layout-shift"].numericValue,
      version: String(report.lighthouseVersion),
    });
  }
  return rows;
}

function three<T extends { path: string }>(items: T[], path: string) {
  const rows = items.filter(item => item.path === path);
  if (rows.length !== 3) throw new Error("Need three independent visits per page at " + path);
  return rows;
}

const counters = process.argv.includes("--counters");
const current = counters ? await readLab("reports/lighthouse-counters", 3104) : await readLab("reports/lighthouse", 3101);
const legacy = process.argv.includes("--compare") ? await readLab("reports/legacy", 3102) : undefined;
const measurements: InteractionSample[] = await json(counters ? "reports/interactions-counters.json" : "reports/interactions.json");
if (measurements.length !== paths.length * 3) throw new Error("Unexpected interaction run count");
if (new Set([...current, ...legacy ?? []].map(entry => entry.version)).size !== 1) {
  throw new Error("Lighthouse versions must match");
}

const pages = paths.map(path => {
  const lab = three(current, path);
  const samples = three(measurements, path);
  if (samples.some(sample => !sample.interactions)) throw new Error("Missing interaction samples");
  if (counters && samples.some(s => s.loadedTags !== 4)) throw new Error("Missing consented scripts");
  const original = legacy && three(legacy, path);
  const oldLcp = original && median(original.map(v => v.lcpMs));
  const oldCls = original && median(original.map(v => v.cls));
  const values = {
    lcpMs: median(lab.map(v => v.lcpMs)),
    cls: median(lab.map(v => v.cls)),
    inpMs: median(samples.map(v => v.inpMs)),
    scriptGzipBytes: Math.max(...samples.map(v => v.scriptGzipBytes)),
  };
  const exceeded = violations(values, samples.some(s => s.service)
    ? ["lcpMs", "cls", "inpMs", "scriptGzipBytes"] : ["lcpMs", "cls", "inpMs"]);
  if (exceeded.length || (oldLcp !== undefined && values.lcpMs >= oldLcp)) process.exitCode = 1;
  return {
    path, loadedTags: counters ? samples[0]!.loadedTags : undefined, lcpMs: Math.round(values.lcpMs), cls: Number(values.cls.toFixed(5)),
    inpMs: values.inpMs, scriptGzipBytes: values.scriptGzipBytes, exceeded,
    trials: {
      lcpMs: lab.map(v => Math.round(v.lcpMs)),
      cls: lab.map(v => Number(v.cls.toFixed(5))),
      inpMs: samples.map(v => v.inpMs),
      interactions: samples.map(v => v.interactions),
    },
    reference: oldLcp !== undefined && oldCls !== undefined ? {
      lcpMs: Math.round(oldLcp), cls: Number(oldCls.toFixed(5)),
      faster: values.lcpMs < oldLcp, lcpMsSaved: Math.round(oldLcp - values.lcpMs),
      trials: original?.map(s => ({ lcpMs: Math.round(s.lcpMs), cls: Number(s.cls.toFixed(5)) })),
    } : undefined,
  };
});

const summary = {
  lighthouse: current[0]!.version,
  counters: counters ? "consented loopback fixtures" : undefined,
  profile: "mobile, simulated 4G, three visits, median LCP/CLS, separate synthetic interactions",
  reference: legacy ? "Local A1 snapshot with third parties, scripts and embeds disabled" : undefined,
  pages,
};
await writeFile(counters ? "reports/performance-counters.json" : "reports/performance.json", JSON.stringify(summary, null, 2) + "\n");
console.log("Pages checked", pages.length, "over budget", pages.filter(p => p.exceeded.length).length);
if (legacy) console.log("Lower median LCP than the offline snapshot", pages.filter(p => p.reference?.faster).length);
