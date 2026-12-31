import { chromium } from "@playwright/test";
const browser = await chromium.launch();
for (const path of ["/", "/services/assembly-home-safety/ikea-furniture-assembly/", "/blog/"]) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), open = new Map(); const t = performance.now();
  page.on("request", r => open.set(r, r.url())); for (const e of ["requestfinished", "requestfailed"]) page.on(e, r => { open.delete(r); if (e === "requestfailed") console.log("LOOK failed", r.url().slice(0, 120), r.failure()?.errorText); });
  await page.goto("https://golden-handyman.com" + path, { waitUntil: "domcontentloaded" });
  const loaded = await page.waitForLoadState("load", { timeout: 12000 }).then(() => "load after " + Math.round(performance.now() - t) + " ms", () => "no load in 12 s");
  console.log("LOOK", path, loaded, "waiting for", [...open.values()].map(u => u.slice(0, 120)).join(" ")); await page.close();
}
await browser.close();
