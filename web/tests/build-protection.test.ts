import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { verifyBuild, verifyServerTraces } from "../scripts/parity/build";
import { agents, files } from "../scripts/parity/launch";
import { business } from "@/config/business";
import { auxiliaryGraph, serializeGraph } from "@/content/schema";

it("rejects server traces of private inventory, test output, secrets and indirect links", () => {
  const root = mkdtempSync(join(tmpdir(), "trace-fixture-"));
  const dir = join(root, ".next", "server");
  mkdirSync(dir, { recursive: true });
  const trace = (files: string[], symlinks: [number, string][] = []) => {
    writeFileSync(join(dir, "page.js.nft.json"), JSON.stringify({ files, symlinks }));
    return () => verifyServerTraces(join(root, ".next"));
  };
  expect(trace(["../../content/paths.json", "../../scripts/inventory/urls.ts"])).not.toThrow();
  for (const file of ["inventory/live.json", "reports/result.json", ".env.local", "site.sqlite-wal", "tests/sample"]) {
    expect(trace(["../../" + file])).toThrow(/server trace/);
  }
  expect(trace(["../../content/alias"], [[0, "../../inventory/live.json"]])).toThrow(/server trace/);
});

it("fails the production build for a leaked test origin or header, including bot-specific noindex", () => {
  const root = mkdtempSync(join(tmpdir(), "test-site-build-"));
  const app = join(root, "server/app");
  mkdirSync(app, { recursive: true });
  const source = business.origin + "/";
  const write = (name: string, text: string) => writeFileSync(join(app, name), text);
  const document = '<link rel="canonical" href="' + source + '"><meta property="og:url" content="' + source +
    '"><main id="main"><div data-template="directory"></div><script type="application/ld+json">' +
    serializeGraph(auxiliaryGraph("/", "Fixture")) + '</script></main><footer class="site-footer"><a href="' +
    business.tel + '">' + business.phone + '</a>' + business.name + business.address.street + business.address.zip +
    business.hours.open + '</footer>';
  writeFileSync(join(root, "routes-manifest.json"), '{"headers":[],"redirects":[]}');
  write("index.meta", '{"headers":{}}');
  write("robots.txt.body", agents.map(agent => "User-agent: " + agent).join("\n") +
    "\nAllow: /\nSitemap: " + source + "sitemap_index.xml");
  const paths = ["/", "/services/", "/services/service-areas/", "/handyman-denver/", "/contact/"];
  write("llms.txt.body", business.name + " " + business.email + " " + business.phone + " ## Services ## Cities " +
    paths.map(path => "[Link](" + business.origin + path + ")").join(" "));
  write("sitemap_index.xml.body", "<sitemapindex>" + files.slice(3).map(path =>
    "<sitemap><loc>" + business.origin + path + "</loc></sitemap>").join("") + "</sitemapindex>");
  for (const path of files.slice(3)) write(path.slice(1) + ".body", "<urlset/>");
  write("page-sitemap.xml.body", "<urlset>" + paths.map(path =>
    "<url><loc>" + business.origin + path + "</loc></url>").join("") + "</urlset>");
  mkdirSync(join(app, "services"));
  for (const path of paths) {
    const name = path === "/" ? "index" : path.slice(1, -1);
    write(name + ".html", document.replaceAll(source, business.origin + path));
    write(name + ".meta", '{"headers":{}}');
  }
  const check = () => verifyBuild(root, paths, true);
  expect(check).not.toThrow();
  write("index.html", document + '<meta name="googlebot" content="NOINDEX">');
  expect(check).toThrow(/meta noindex/);
  write("index.html", document + "<p>new.golden-handyman.com</p>");
  expect(check).toThrow(/temporary host/);
  write("index.html", document);
  write("index.meta", '{"headers":{"X-Robots-Tag":"noindex"}}');
  expect(check).toThrow(/X-Robots-Tag/);
  write("index.meta", '{"headers":{}}');
  writeFileSync(join(root, "routes-manifest.json"), JSON.stringify({
    headers: [{ regex: "^/", headers: [{ key: "x-robots-tag", value: "googlebot: noindex" }] }], redirects: [],
  }));
  expect(check).toThrow(/X-Robots-Tag/);
});
