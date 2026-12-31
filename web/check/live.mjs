// Every service page of the live website on a phone and on a computer: only opens pages, sends nothing.
import { chromium } from "@playwright/test";
import list from "../content/service-reviews.json" with { type: "json" };
const base = "https://golden-handyman.com", browser = await chromium.launch();
const kept = ["assembly-home-safety/desk-assembly", "assembly-home-safety/furniture-anti-tip-anchoring", "assembly-home-safety/murphy-bed-assembly-installation", "assembly-home-safety/office-depot-furniture-assembly", "assembly-home-safety/overhead-garage-storage-rack-installation", "assembly-home-safety/prefabricated-shed-assembly", "doors-window-screens/deadbolt-installation", "doors-window-screens/door-weatherstripping-replacement", "handyman-repairs/bath-shower-caulking", "handyman-repairs/interior-painting", "outdoor-repairs-installations/fence-repair", "outdoor-repairs-installations/gate-repair", "outdoor-repairs-installations/small-debris-removal"].map(p => `/services/${p}/`);
const out = (file, data) => console.log(`PIC ${file}\n` + data.toString("base64").match(/.{1,4000}/g).map(l => "B64 " + l).join("\n") + "\nEND");
const pages = [...Object.keys(list.pages), ...kept], extra = ["/", "/services/", "/contact/", "/2026/12/30/local-resource-for-homeowners-castle-rock-insurance/"];
const shots = ["/tv-mounting-in-the-denver-area/", "/services/kitchen-bathroom-fittings/dishwasher-installation/", "/services/assembly-home-safety/ikea-furniture-assembly/"];
let bad = 0, n = 0;
for (const [w, h] of process.argv[2] === "phone" ? [[390, 844]] : [[1440, 900]]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: "reduce" });
  const queue = [...pages, ...extra];
  await Promise.all(Array.from({ length: 5 }, async () => {
    const page = await context.newPage(); let errors = [];
    page.on("pageerror", e => errors.push("error " + e.message.slice(0, 100)));
    page.on("response", r => { if (r.status() >= 400 && r.url().startsWith(base)) errors.push(r.status() + " " + r.url()); });
    page.on("request", r => { if (/yelp\./.test(r.url())) errors.push("yelp " + r.url()); });
    for (let path; path = queue.shift();) {
      errors = []; n++;
      const r = await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 20000 }).catch(e => ({ status: () => "no answer " + e.message.slice(0, 60) }));
      const reviews = page.locator(".service-reviews");
      if (await reviews.count()) await reviews.scrollIntoViewIfNeeded();
      const g = await page.evaluate(() => ({
        wide: document.documentElement.scrollWidth - innerWidth, h1: document.querySelectorAll("h1").length,
        yelp: /data-yelp-card|yelp-review|[?&]hrid=/.test(document.documentElement.outerHTML),
        names: [...document.querySelectorAll(".service-reviews > .service-quotes figcaption b")].map(b => b.textContent),
        old: !!document.querySelector(".service-reviews summary"), cut: [...document.querySelectorAll(".service-quotes figure")].filter(f => f.offsetParent && f.scrollWidth > f.clientWidth + 1).length,
        phone: !!document.querySelector('a[href="tel:+13028589771"]'),
      }));
      const want = list.pages[path]?.reviews.map(k => list.reviews[k].name).join();
      const wrong = [r.status() !== 200 && "status " + r.status(), g.wide > 0 && "wide " + g.wide, g.h1 !== 1 && "h1 " + g.h1, g.yelp && "yelp", g.cut && "cut " + g.cut, !g.phone && "no phone",
        want && g.names.join() !== want && "names " + g.names.join(), kept.includes(path) && !g.old && "not the earlier block", ...errors].filter(Boolean);
      if (n % 20 === 0) console.log("done", n, Math.round(performance.now() / 1000) + " s");
      if (wrong.length) { bad++; console.log("BAD", w, path, wrong.join(" | ")); }
      if (shots.includes(path)) out(`live-${path.split("/").at(-2)}-${w}.jpg`, await reviews.screenshot({ style: ".site-header, .mobile-actions { visibility: hidden !important }", type: "jpeg", quality: 88 }));
    }
  }));
  await context.close();
}
console.log("pages looked", n, "bad", bad); await browser.close();
