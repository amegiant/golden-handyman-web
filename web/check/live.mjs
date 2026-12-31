import { chromium } from "@playwright/test";
import list from "../content/service-reviews.json" with { type: "json" };
const browser = await chromium.launch(), context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
const queue = Object.keys(list.pages).slice(0, 40), times = [];
await Promise.all(Array.from({ length: 4 }, async () => { const page = await context.newPage(); for (let p; p = queue.shift();) { const t = performance.now(); await page.goto("https://golden-handyman.com" + p, { waitUntil: "load", timeout: 15000 }).catch(e => console.log("LOOK", p, e.message.slice(0, 60))); times.push(Math.round(performance.now() - t)); } }));
times.sort((a, b) => a - b); console.log("LOOK load of 40 pages, 4 at once: median", times[20], "slowest", times.at(-1)); await browser.close();
