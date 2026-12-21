import { expect, it } from "vitest";
import { load } from "cheerio";
import { business } from "../../src/config/business";
import { parsePage } from "../inventory/parse";
import { cityName, pageKind, publicGraph } from "./metadata";
import { preparePage, type ImportContext } from "./prepare";

const context = (): ImportContext => ({
  assets: {}, reviews: [{ text: "fixture-A", rating: 5 }], remote: new Map(), styles: new Map(),
});
const star = '<img class="ti-star" src="https://cdn.trustindex.io/assets/platform/Google/star/f.svg">';
const url = business.origin + "/about/";

it("keeps the source page while stripping active and identifying plugin elements", () => {
  const source = `<title>About</title><main><style>.gh-site p{background:url(https://example.invalid/x);color:black}</style>
    <div class="gh-site"><h2>About</h2><p>Public copy.</p>
    <a href="/services/#section">Services</a>
    <form action="/old"><input type="hidden" value="fixture-private"/><label>Name</label></form>
    <img src="https://example.invalid/brand.png?param=fixture-private" alt="Brand"/>
    <div class="ti-widget"><div class="ti-name">fixture-private</div>
      <span class="ti-stars">${star.repeat(5)}</span><div class="ti-review-text-container">fixture-A</div></div></div>
    <script>fixture-private</script></main>`;
  const ctx = context();
  const page = preparePage(url, source, parsePage(source, url), ctx);
  expect(page).toContain("Public copy.");
  expect(page).toContain('href="/services/#section"');
  expect(page).toContain('class="slot-estimate"');
  expect(page).toContain('class="slot-reviews"');
  expect(page).not.toMatch(/fixture-private|<form|<input|<script|example.invalid|<style/);
  expect([...ctx.styles.values()].join("")).not.toContain("url(");
  expect([...ctx.remote.keys()]).toEqual(["https://example.invalid/brand.png"]);
});

it("requires review for unknown first-party photos and testimonial changes", () => {
  const source = "<title>About</title><main><img src='/image.jpg' alt='Project'></main>";
  expect(() => preparePage(url, source, parsePage(source, url), context())).toThrow("Unreviewed local image");
  const changed = '<title>About</title><main><div class="ti-widget"><div class="ti-review-text-container">fixture-B</div></div></main>';
  expect(() => preparePage(url, changed, parsePage(changed, url), context())).toThrow("Review text changed");
});

it("separates geography and service names while preserving dates", () => {
  const path = "/services/service-areas/greenwood-village/mantel-floating-shelf-installation/";
  expect(cityName(path, pageKind(path))).toBe("Greenwood Village");
  expect(pageKind(path)).toBe("city-service");
  expect(pageKind("/2026/10/09/loose-towel-bar-check-mount/")).toBe("article");
  expect(pageKind("/services/drywall-repair/")).toBe("service");
  expect(() => pageKind("/unknown/")).toThrow();
});

it("replaces author identifiers and removes profile data", () => {
  const person = { "@type": "Person", "@id": "fixture-account", name: business.name, image: "fixture-avatar" };
  const article = { "@type": "Article", author: { "@id": person["@id"] } };
  const graph = JSON.stringify(publicGraph([{ "@graph": [article, person] }]));
  expect(graph).not.toContain("fixture");
  expect(graph.match(/#author/g)).toHaveLength(2);
  expect(() => publicGraph([{ ...person, name: "fixture-author" }])).toThrow();
});

it("treats inline markup as inert text", () => {
  const source = "<title>About</title><main><h2>About</h2><p>&lt;script&gt;</p></main>";
  const page = preparePage(url, source, parsePage(source, url), context());
  const html = page.split("---\n").at(-1)!;
  expect(load(html)("p").text()).toBe("<script>");
});

it("stops the import when a quote loses its verified rating or the star source changes", () => {
  for (const stars of ["", star.repeat(4), star.repeat(5).replace("f.svg", "e.svg")]) {
    const html = `<title>About</title><main><div class="ti-widget">
      <span class="ti-stars">${stars}</span><div class="ti-review-text-container">fixture-A</div>
    </div></main>`;
    expect(() => preparePage(url, html, parsePage(html, url), context())).toThrow("Review rating changed");
  }
});
