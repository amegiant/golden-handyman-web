import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { load } from "cheerio";
import { audit, save, testOrigin } from "../scripts/seo-parity.ts";
import { parsePage } from "../scripts/inventory/parse.ts";
import { site } from "../scripts/inventory/request.ts";
import { comparePage } from "../scripts/parity/compare.ts";
import { compareSchema } from "../scripts/parity/schema.ts";
import { makeReport, renderReport } from "../scripts/parity/report.ts";

const url = site + "/fixture/";
const html = `<!doctype html><html><head>
<title>Repairs</title><link rel="canonical" href="${url}">
<meta name="description" content="Test description"><meta name="robots" content="index, follow">
<meta property="og:title" content="A"><meta name="twitter:card" content="summary">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[
{"@type":"Service","@id":"#job","provider":{"@id":"#company"},"areaServed":["Example"]},
{"@type":"FAQPage","mainEntity":[{"@type":"Question","name":"When?","acceptedAnswer":{"@type":"Answer","text":"Monday"}}]}
]}</script></head><body>
<main><h1>Job</h1><h2>One</h2><h3>Two</h3><p>Tests retain all of these words.</p>
<a href="/inside/">Service</a><img src="/demo.jpg" alt="A wall"><img src="/sign.jpg" alt="">
<a href="/large.jpg">Large</a></main></body></html>`;
const page = { url, status: 200, finalStatus: 200, finalUrl: url, content: parsePage(html, url) };
const inventory = { pages: [page], sitemapUrls: [url], sitemaps: [] };
const compare = (s: string) => comparePage(page, 200, parsePage(s, url), {});

it("reports the approved TV guarantee while rejecting any other heading change or missing range", () => {
  const tv = site + "/tv-mounting-in-the-denver-area/";
  const source = html.replace("One", "30-day workmanship guarantee");
  const current = html.replace("One", "Workmanship guarantee of up to 180 days")
    .replace("Tests", "We guarantee our workmanship for 30 to 180 days. Tests");
  const check = (text: string, path = tv) => comparePage(
    { ...page, url: path, content: parsePage(source, path) }, 200, parsePage(text, path), {});
  expect(check(current).failures).toEqual([]);
  expect(renderReport(makeReport([check(current)], "inventory"))).toContain("data-warranty-changes");
  expect(check(current.replace("Two", "Renamed")).failures).toContain("H2/H3");
  expect(check(current, url).failures).toContain("H2/H3");
  expect(check(current.replace("30 to 180 days", "180 days")).failures).toContain("workmanship guarantee");
  expect(check(source).failures).toContain("workmanship guarantee");
});

it("passes preserved content with additions and never requires fewer words", () => {
  const changes = html.replace("</main>", "<h3>Extra question</h3><p>New copy</p></main>")
    .replace('"@type":"Service"', '"@type":["Service","Thing"],"name":"Example"');
  expect(makeReport([compare(changes)], "inventory").summary.status).toBe("PASS");
  expect(makeReport([], "inventory").summary.status).toBe("BLOCKED");
});

it.each([
  ["title", "Repairs", "Paint"], ["description", "Test description", ""],
  ["canonical", url, site + "/"], ["robots", "index, follow", "noindex"],
  ["openGraph", 'content="A"', 'content="B"'], ["twitter", '"summary"', '"player"'],
  ["H1", "<h1>Job</h1>", ""], ["H1", "<h1>Job", "<h1>Extra</h1><h1>Job"],
  ["H2/H3", "<h2>One</h2><h3>Two</h3>", "<h3>Two</h3><h2>One</h2>"],
  ["words", "Tests retain all of these words.", "Shorter."],
  ["JSON-LD", "https://schema.org", "https://example.invalid"],
  ["JSON-LD", "Monday", "Tuesday"], ["JSON-LD", '["Example"]', '["Other"]'],
  ["JSON-LD", "#company", "#other"], ["JSON-LD", '"@type":"Service"', '"@type":"Product"'],
  ["JSON-LD", '"@graph":[', '"@graph":{'], ["internal links", "/inside/", "/outside/"],
  ["linked images", "/large.jpg", "/new.jpg"], ["local images", "/demo.jpg", "/other.jpg"],
  ["alt", 'alt="A wall"', 'alt="Not the same"'], ["alt", 'alt=""', ""],
])("reports a corrupted %s", (field, from, to) => {
  const broken = compare(html.replace(from, to));
  expect(broken.failures).toContain(field);
  expect(makeReport([broken], "inventory").summary.status).toBe("BLOCKED");
});

it("detects swapped alternative texts on different images", () => {
  const broken = compare(html.replace('alt=""', 'alt="A wall"').replace('alt="A wall"', 'alt=""'));
  expect(broken.failures).toContain("alt");
});

it("preserves repeated nodes and notices duplicate identifiers", () => {
  const faq = { "@id": "#faq", "@type": "FAQPage" };
  expect(compareSchema([faq, faq], [faq]).missing).toEqual([2]);
  expect(compareSchema([faq], [faq, faq]).duplicateIds).toBe(1);
});

it("requires the fallback alt even if an old video poster shared its URL", () => {
  const before = html.replace("<main>", '<main><video poster="/demo.jpg"></video>');
  const old = { ...page, content: parsePage(before, url) };
  expect(comparePage(old, 200, page.content, {}).failures).toEqual([]);
  expect(comparePage(old, 200, parsePage(html.replace("A wall", "Other"), url), {}).failures).toContain("alt");
});

it("reports removed widgets separately and does not expose private source values", async () => {
  const raw = html.replace("<main>", `<main>
    <img src="https://example.invalid/logo.jpg" alt="synthetic-identity">
    <img src="https://cdn.trustindex.io/avatar.png" alt="synthetic-identity">
    <script type="application/ld+json">{"@type":"Person","name":"Example","@id":"synthetic-identity","image":"private"}</script>`);
  const after = html.replace("<main>", '<main><script type="application/ld+json">{"@type":"Person","name":"Example","@id":"#author"}</script>');
  const comparison = comparePage({ ...page, content: parsePage(raw, url) }, 200, parsePage(after, url), {});
  const report = makeReport([comparison], "inventory");
  expect(report.summary.media).toMatchObject({ widget: 1, external: 1 });
  expect(report.summary.profiles).toBe(1);
  expect(report.summary.failed).toBe(1);
  const directory = await mkdtemp(join(tmpdir(), "seo-parity-test-"));
  await save(report, directory);
  await expect(save(report, directory)).rejects.toMatchObject({ code: "EEXIST" });
  const json = await readFile(join(directory, "seo-parity.json"), "utf8");
  const document = await readFile(join(directory, "seo-parity.html"), "utf8");
  expect(JSON.parse(json)).toEqual(report);
  expect(json + document).not.toContain("synthetic-identity");
  expect(load(document)("tbody tr")).toHaveLength(1);
  comparison.path = "<script>fixture</script>";
  expect(load(renderReport(report))("script")).toHaveLength(0);
});

it("checks the exact path without following redirects or using cookies", async () => {
  const request = vi.fn(async () => new Response(null, { status: 301, headers: { location: "/elsewhere/" } }));
  const [result] = await audit(inventory, "http://localhost:3000", {}, request);
  expect(request).toHaveBeenCalledExactlyOnceWith("http://localhost:3000/fixture/",
    expect.objectContaining({ method: "GET", credentials: "omit", redirect: "manual" }));
  expect(result?.failures).toEqual(["status", "target document"]);
});

it("continues past an unavailable document and rejects unsafe or incomplete inventories", async () => {
  const origin = "http://127.0.0.1:3000";
  const fail = async () => { throw new Error("No transport"); };
  expect((await audit(inventory, origin, {}, fail))[0]?.status).toBe(0);
  await expect(audit({ ...inventory, pages: [] }, origin, {}, fail)).rejects.toThrow("source URL");
  await expect(audit({ ...inventory, sitemapUrls: [] }, origin, {}, fail)).rejects.toThrow("Empty");
  await expect(audit({ ...inventory, sitemapUrls: [url, url] }, origin, {}, fail)).rejects.toThrow("repeated");
  for (const value of [site, "https://new.golden-handyman.com.evil.invalid", origin + "/other", origin + "?test",
    "https://example.invalid@new.golden-handyman.com"]) expect(() => testOrigin(value)).toThrow();
});

it("explains changed typography without silently allowing a source JSON-LD mismatch", () => {
  const comparison = compare(html.replace("Monday", "Monday "));
  expect("faq" in comparison && comparison.faq.typography).toBe(1);
  expect(comparison.failures).toContain("JSON-LD");
  expect(makeReport([comparison], "inventory").summary.status).toBe("BLOCKED");
  const changed = compare(html.replace("Monday", "Tuesday"));
  expect("faq" in changed && changed.faq.unmatched).toEqual([1]);
});
