import { chromium } from "@playwright/test";
import { gzipSync } from "node:zlib";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as pause } from "node:timers/promises";
import { median, syntheticINP, violations } from "./limits.ts";
import paths from "./pages.json" with { type: "json" };

const counters = process.argv.includes("--counters");
const origin = counters ? "http://127.0.0.1:3104" : "http://127.0.0.1:3103";
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
  (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined);
const server = spawn(process.execPath, counters ? ["scripts/performance/counters.ts"] : ["scripts/start.ts", "--port", "3103"], {
  stdio: ["ignore", "inherit", "inherit"],
  env: { ...process.env, LEAD_MODE: "demo", ANALYTICS_MODE: "", CRM_PUBLIC_READS: "off" },
});
const results: { path: string; service: boolean; inpMs: number; scriptGzipBytes: number; interactions: number }[] = [];
try {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (server.exitCode !== null) throw new Error("Performance server exited");
    try {
      const response = await fetch(origin + "/api/lead");
      await response.body?.cancel();
      if (response.ok) break;
    } catch { /* The loopback listener may still be starting. */ }
    if (attempt === 119) throw new Error("Local performance server unavailable");
    await pause(250);
  }

  const browser = await chromium.launch({ executablePath });
  try {
    for (const path of [...paths, ...paths, ...paths]) {
      const page = await browser.newPage({
        viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: "block",
      });
      const cdp = await page.context().newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8,
        uploadThroughput: 750 * 1024 / 8, connectionType: "cellular4g",
      });
      const scripts: Promise<Buffer>[] = [];
      let blocked = false;
      await page.route("**/*", route => {
        if (new URL(route.request().url()).origin === origin) return route.continue();
        blocked = true;
        return route.abort();
      });
      page.on("response", response => {
        if (response.request().resourceType() === "script") scripts.push(response.body());
      });
      await page.addInitScript(() => {
        const timings: { interactionId: number; duration: number; event: string; control: string; inputDelay: number; processing: number }[] = [];
        Object.assign(window, { timings });
        const save = (list: PerformanceObserverEntryList) => {
          for (const entry of list.getEntries()) {
            const { interactionId, duration } = entry as PerformanceEventTiming;
            const { processingStart, processingEnd } = entry as PerformanceEventTiming;
            const target = (entry as PerformanceEventTiming).target;
            if (interactionId) timings.push({
              interactionId, duration, event: entry.name,
              control: target instanceof Element ? ["menu-toggle", "services-toggle", "service-search", "call-action", "text-action"]
                .find(key => target.closest("." + key)) ?? "other" : "other",
              inputDelay: Math.round(processingStart - entry.startTime),
              processing: Math.round(processingEnd - processingStart),
            });
          }
        };
        new PerformanceObserver(save).observe({ type: "first-input", buffered: true });
        const timingOptions = { type: "event", buffered: true, durationThreshold: 16 };
        new PerformanceObserver(save).observe(timingOptions);
        document.addEventListener("click", event => {
          if (event.target instanceof Element && event.target.closest('a[href^="tel:"],a[href^="sms:"]')) event.preventDefault();
        }, true);
      });
      const response = await page.goto(origin + path, { waitUntil: "networkidle", timeout: 60_000 });
      if (response?.status() !== 200 || blocked || !scripts.length) throw new Error("Unmeasurable page " + path);
      if (counters) {
        await page.waitForFunction(() => (window as Window & { labCounters?: string[] }).labCounters?.length === 4,
          undefined, { timeout: 6000 });
        const tags = await page.evaluate(() => (window as Window & { labCounters?: string[] }).labCounters!.sort().join(","));
        if (tags !== "clarity,gtag,gtm,pixel") throw new Error("Consent or counters missing");
      }
      const inline = await page.evaluate(() => [...document.scripts]
        .filter(tag => !tag.src && tag.type !== "application/ld+json").map(tag => tag.textContent ?? ""));
      const scriptGzipBytes = [...await Promise.all(scripts), ...inline.map(value => Buffer.from(value))]
        .reduce((bytes, source) => bytes + gzipSync(source).length, 0);
      const service = await page.locator('[data-template="service"], [data-template="tv"], [data-template="city-service"]').count() > 0;
      await page.locator(".menu-toggle > summary").tap();
      await page.locator(".services-toggle > summary").tap();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
      await page.locator(".service-search > summary").tap();
      await page.locator("#service-query").pressSequentially("door", { delay: 80 });
      await page.locator(".search-list a").first().waitFor();
      await page.keyboard.press("Escape");
      for (const selector of ["a.call-action", "a.text-action"]) await page.locator(".mobile-actions " + selector).tap();
      await page.waitForTimeout(500);
      const entries = await page.evaluate(() => (window as Window & typeof globalThis & {
        timings: { interactionId: number; duration: number }[];
      }).timings);
      if (blocked) throw new Error("Unexpected external request during interactions");
      const inpMs = syntheticINP(entries);
      const exceeded = violations({ inpMs, scriptGzipBytes }, service ? ["inpMs", "scriptGzipBytes"] : ["inpMs"]);
      const slowest = entries.find(entry => entry.duration === inpMs);
      const row = { path, service, inpMs, slowest, loadedTags: counters ? 4 : 0, scriptGzipBytes, interactions: new Set(entries.map(e => e.interactionId)).size, exceeded };
      results.push(row);
      console.log(JSON.stringify(row));
      // Keep every visit, including slow outliers, in the local report.
      await page.close();
    }
    for (const path of paths) {
      const samples = results.filter(row => row.path === path);
      const inpMs = median(samples.map(s => s.inpMs));
      const scriptGzipBytes = Math.max(...samples.map(s => s.scriptGzipBytes));
      const exceeded = violations({ inpMs, scriptGzipBytes },
        samples.some(s => s.service) ? ["inpMs", "scriptGzipBytes"] : ["inpMs"]);
      if (samples.length !== 3 || exceeded.length) {
        console.error("Mobile performance gate failed", path, exceeded.join(", "), inpMs, scriptGzipBytes);
        process.exitCode = 1;
      }
    }
    await mkdir("reports", { recursive: true });
    await writeFile(counters ? "reports/interactions-counters.json" : "reports/interactions.json", JSON.stringify(results, null, 2) + "\n");
  } finally { await browser.close(); }
} finally {
  if (server.exitCode === null) {
    const exit = once(server, "exit");
    server.kill("SIGTERM");
    await exit;
  }
}
