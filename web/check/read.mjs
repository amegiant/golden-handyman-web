import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { load } from "cheerio";
import { chromium } from "@playwright/test";
const [, , name] = process.argv;
const origin = "http://127.0.0.1:3200";
mkdirSync("check/out", { recursive: true });
const result = {};
for (const path of []) {
  const response = await fetch(origin + path);
  const $ = load(await response.text());
  const data = $('main script[type="application/ld+json"], .migrated script[type="application/ld+json"]').toArray().map(n => $(n).text());
  const meta = [$("title").text(), $("meta[name=description]").attr("content"), $("link[rel=canonical]").attr("href")];
  const faq = $(".service-faq details").toArray().map(n => [$(n).find("h3").text(), $(n).children("p").text().replace(/\s+/g, " ").trim()]);
  $("script,style").remove();
  result[path] = { status: response.status, meta, data, faq, text: $("body").text().replace(/\s+/g, " ").trim() };
}
writeFileSync("check/out/" + name + ".json", JSON.stringify(result));
const browser = await chromium.launch();
for (const [width, slug] of [[390, "wardrobe-assembly"], [390, "desk-assembly"], [1440, "desk-assembly"]]) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: width < 500 ? 2 : 1, reducedMotion: "reduce" });
  await page.goto(origin + "/services/assembly-home-safety/" + slug + "/", { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "nextjs-portal{display:none}" });
  await page.screenshot({ path: `check/out/${name}-${slug}-${width}-top.png` });
  await page.locator(".service-faq details").first().evaluate(el => { el.open = true; });
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".service-faq details").first().evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 210));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `check/out/${name}-${slug}-${width}.png` });
  console.log(name, slug, width, "fits", await page.evaluate(() => document.documentElement.scrollWidth) <= width);
}
await browser.close();
