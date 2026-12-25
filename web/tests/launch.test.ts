import { expect, it } from "vitest";
import { getPage, paths } from "@/content/pages";
import { GET as guide } from "@/app/llms.txt/route";
import { business } from "@/config/business";
import { agents, directRedirect, guideValid, inspectPage, mapsValid, protection, robotsValid } from "../scripts/parity/launch";
import { expectations, verifiedLab } from "../scripts/parity/probe";
import { makeReport, renderReport } from "../scripts/parity/report";
import { maps, sitemap } from "@/lib/sitemaps";
import controls from "../scripts/performance/pages.json";

const url = business.origin + "/";
const sample = `<head><link rel="canonical" href="${url}"><meta property="og:url" content="${url}">
<script type="application/ld+json">{"@context":"https://schema.org","url":"${url}"}</script></head>
<body><main id="main"><h1>Sample</h1></main></body>`;
const preview = "https://new.golden-handyman.com/";

it("rejects staging links, robot directives and early vendor tags in built public HTML", () => {
  expect(inspectPage("/", sample).issues).toEqual([]);
  for (const text of ['<meta name="robots" content="noindex,follow">', '<meta name="Googlebot" content="NONE">',
    '<a href="' + preview + '">Staging</a>']) {
    expect(inspectPage("/", sample.replace("</head>", text + "</head>")).issues.length).toBeGreaterThan(0);
  }
  for (const field of ['href="', 'content="', '"url":"']) {
    expect(inspectPage("/", sample.replace(field + url, field + preview)).issues.length).toBeGreaterThan(0);
  }
  expect(inspectPage("/", sample + '<meta property="og:image" content="https://other.invalid/pic">').issues)
    .toContain("Open Graph asset");
  expect(inspectPage("/", sample + '<script src="https://www.clarity.ms/tag/fixture"></script>').immediateTags).toBe(true);
  const list = "/category/blog/";
  const page = sample.replaceAll(url, business.origin + list);
  expect(inspectPage(list, page).issues).toEqual(["missing noindex"]);
  expect(inspectPage(list, page.replace("</head>", '<meta name="robots" content="noindex, follow"></head>')).issues).toEqual([]);
  expect(protection(null, true)).toBe(true);
  expect(protection("index, googlebot: noIndex", true)).toBe(false);
  expect(protection(null, false)).toBe(false);
  expect(protection("noindex", false)).toBe(true);
});

it("requires visible server-rendered block contents and known page paths", () => {
  const content = '<div data-crm="reviews"><blockquote>Sample quote</blockquote></div>' +
    '<ul data-crm="jobs"><li><time>January</time><a>Sample</a></li></ul>' +
    '<span data-crm="price">from $1, labor</span><img data-crm="photo" src="/example.jpg" alt="Test image">';
  const document = (part: string) => inspectPage("/", sample.replace("</main>", part + "</main>")).found;
  expect(document(content)).toEqual(["reviews", "jobs", "price", "photo"]);
  for (const hidden of ["<section hidden>", '<section aria-hidden="true">', "<template>", "<script>"]) {
    expect(document(hidden + content)).toEqual([]);
  }
  expect(document('<div data-crm="price"></div>')).toEqual([]);
  expect(expectations({ reviews: ["/"] }, paths)).toEqual({ reviews: ["/"] });
  for (const invalid of [{ jobs: [] }, { price: ["https://example.invalid/"] }, { other: ["/"] }, null]) {
    expect(() => expectations(invalid, paths)).toThrow();
  }
});

it("requires a direct 301 to the exact origin and path", () => {
  for (const status of [200, 302, 307, 308, 410]) expect(directRedirect(status, "/", business.origin, "/")).toBe(false);
  expect(directRedirect(301, preview, business.origin, "/")).toBe(false);
  expect(directRedirect(301, "/old/", business.origin, "/")).toBe(false);
  expect(directRedirect(301, "/", business.origin, "/")).toBe(true);
});

it("requires the approved guide, public robots groups and complete maps", async () => {
  const text = await (await guide()).text();
  expect(guideValid(text, paths)).toBe(true);
  for (const path of paths.filter(path => getPage(path)?.kind === "city")) expect(text).toContain(business.origin + path);
  expect(guideValid(text.replaceAll(url, preview), paths)).toBe(false);
  const robots = agents.map(name => "User-agent: " + name).join("\n") +
    "\nAllow: /\nDisallow: /api/\nSitemap: " + url + "sitemap_index.xml";
  expect(robotsValid(robots)).toBe(true);
  for (const agent of agents) expect(robotsValid(robots + "\nUser-agent: " + agent + "\nDisallow: /")).toBe(false);
  const docs = new Map<string, string>();
  for (const name of ["sitemap_index.xml", ...maps] as const) docs.set("/" + name, await sitemap(name).text());
  expect(mapsValid(docs, [...paths, "/partners/"])).toBe(true);
  docs.set("/page-sitemap.xml", docs.get("/page-sitemap.xml")!.replace(url, preview));
  expect(mapsValid(docs, [...paths, "/partners/"])).toBe(false);
});

it("keeps incomplete counter checks and pending blocks visible in the report", () => {
  const pages = controls.map(path => ({ path, loadedTags: 4, lcpMs: 1000, cls: 0, inpMs: 152, scriptGzipBytes: 20000, exceeded: [] }));
  const data = { pages, counters: "consented loopback fixtures" };
  expect(verifiedLab(data)).toBe(true);
  pages[0]!.loadedTags = 3;
  expect(verifiedLab(data)).toBe(false);
  pages[0]!.loadedTags = 4;
  pages[1]!.inpMs = 201;
  expect(verifiedLab(data)).toBe(false);
  const report = makeReport([{ path: "/", oldStatus: 200, status: 200, failures: [] }], "inventory",
    [{ title: "3b.2 Server HTML", status: "PENDING", detail: "Missing evidence", paths: [] }]);
  expect(report.summary.status).toBe("BLOCKED");
  expect(renderReport(report)).toContain("3b.2 Server HTML");
});
