import { load } from "cheerio";
import { business } from "../../src/config/business.ts";
import { listed } from "../../src/lib/indexing.ts";
import { hasTimeRate, mentionsTimeRate } from "../../src/lib/price-policy.ts";
import { structuredIssues } from "./structured.ts";
import { parseSitemap } from "../inventory/parse.ts";

const site = business.origin;
const temporary = /\b(?:new\.golden-handyman\.com|(?:staging|preview|test)\.golden-handyman\.com|localhost|127\.0\.0\.1)\b/i;
const noIndex = /\b(?:noindex|none)\b/i;
export const agents = ["*", "GPTBot", "OAI-SearchBot", "PerplexityBot", "ClaudeBot", "Google-Extended", "Bingbot"];
export const blocks = ["reviews", "jobs", "price", "photo"] as const;
export type Block = (typeof blocks)[number];
export const files = ["/robots.txt", "/llms.txt", "/sitemap_index.xml", "/page-sitemap.xml",
  "/post-sitemap.xml"];

function containsPage(node: unknown, url: string): boolean {
  if (Array.isArray(node)) return node.some(item => containsPage(item, url));
  if (!node || typeof node !== "object") return false;
  const record = node as Record<string, unknown>;
  return record.url === url || containsPage(record["@graph"], url);
}

function invalidOrigin(value: unknown): boolean {
  if (Array.isArray(value)) return value.some(invalidOrigin);
  if (!value || typeof value !== "object") return false;
  const node = value as Record<string, unknown>;
  if (typeof node.url === "string" && !node.url.startsWith(site + "/")) return true;
  if (typeof node["@id"] === "string" && /^https?:/.test(node["@id"]) &&
      !node["@id"].startsWith(site + "/")) return true;
  return invalidOrigin(node["@graph"]);
}

export function inspectPage(path: string, html: string) {
  const $ = load(html);
  const issues: string[] = [];
  const expected = site + path;
  const copy = $("body").clone();
  copy.find("script,style").remove();
  copy.find("br").before(" ");
  copy.find("p,h1,h2,h3,h4,h5,h6,section,div,li,label,summary,td,th,footer,header").before(" ").after(" ");
  const fields = $("meta[content],[title],[alt],[placeholder],[aria-label],input[value]").toArray()
    .flatMap(element => ["content", "title", "alt", "placeholder", "aria-label", "value"]
      .map(key => element.attribs[key] ?? ""));
  if ([$("title").text(), copy.text(), ...fields].some(mentionsTimeRate)) issues.push("time-based pricing");
  if (temporary.test(html)) issues.push("temporary host");
  if (!$("main#main").length || $("template[data-dgst]").length) issues.push("incomplete HTML");
  const hidden = $("meta[name]").toArray().some(node =>
    /bot|robots|google-extended/i.test($(node).attr("name")!) && noIndex.test($(node).attr("content") ?? ""));
  if (hidden === listed(path)) issues.push(hidden ? "meta noindex" : "missing noindex");
  for (const [selector, attribute, name] of [
    ["link[rel=canonical]", "href", "canonical"], ['meta[property="og:url"]', "content", "Open Graph"],
  ] as const) {
    if ($(selector).length !== 1 || $(selector).attr(attribute) !== expected) issues.push(name);
  }
  if ($('meta[property="og:image"],meta[property="og:image:secure_url"]').toArray()
    .some(node => !$(node).attr("content")?.startsWith(site + "/"))) issues.push("Open Graph asset");
  let structured = ["invalid JSON-LD"];
  try {
    const docs = $('script[type="application/ld+json"]').toArray().map(node => JSON.parse($(node).text()));
    if (hasTimeRate(docs) && !issues.includes("time-based pricing")) issues.push("time-based pricing");
    structured = structuredIssues(path, $, docs);
    if (!containsPage(docs, expected) || invalidOrigin(docs) || temporary.test(JSON.stringify(docs))) issues.push("structured origin");
  } catch {
    issues.push("structured document");
  }
  const immediateTags = $("script[src],link[rel=preload],link[rel=modulepreload]").toArray().some(node =>
    /googletagmanager|google-analytics|googleadservices|facebook\.net|clarity\.ms/i.test($(node).attr("src") ?? $(node).attr("href") ?? ""));
  const visible = $("main").clone();
  visible.find("script,style,template,noscript,[hidden],[aria-hidden=true]").remove();
  const found = blocks.filter(name => {
    const section = visible.find('[data-crm="' + name + '"]');
    if (!section.length) return false;
    if (name === "reviews") return !!section.find("blockquote").text().trim();
    if (name === "jobs") return !!section.find("li time").text().trim() && !!section.find("li a").text().trim();
    if (name === "price") return /from\s+\$[\d,.]+/i.test(section.text());
    const images = section.find("img").add(section.filter("img"));
    return images.toArray().some(node => /^\/(?!\/)/.test($(node).attr("src") ?? "") && !!$(node).attr("alt")?.trim());
  });
  return { issues, structured, found, immediateTags };
}

export function protection(value: string | null, production: boolean) {
  return production ? !noIndex.test(value ?? "") : /\bnoindex\b/i.test(value ?? "");
}

export function robotsValid(text: string) {
  // Require an explicit allow for public content and allow only narrow private exclusions.
  const lines = text.split(/\r?\n/).map(line => line.split("#")[0]!.trim().toLowerCase()).filter(Boolean);
  if (!lines.includes("sitemap: " + site + "/sitemap_index.xml") || temporary.test(text)) return false;
  const groups: { names: string[]; directives: string[] }[] = [];
  for (const line of lines) {
    const [key, ...rest] = line.split(":");
    const value = rest.join(":").trim();
    if (key!.trim() === "user-agent") {
      if (!groups.length || groups.at(-1)!.directives.length) groups.push({ names: [], directives: [] });
      groups.at(-1)!.names.push(value);
    } else if (["allow", "disallow"].includes(key!.trim())) {
      if (!groups.length) return false;
      groups.at(-1)!.directives.push(key!.trim() + ":" + value);
    }
  }
  return agents.every(agent => {
    const matches = groups.filter(group => group.names.includes(agent.toLowerCase()));
    return matches.length > 0 && matches.every(group => group.directives.includes("allow:/") &&
      group.directives.every(d => !d.startsWith("disallow:") || ["disallow:", "disallow:/api/", "disallow:/admin/"].includes(d)));
  });
}

export function guideValid(text: string, paths: string[]) {
  const links = [...text.matchAll(/\]\(([^)]+)\)/g)].map(match => match[1]!);
  return !temporary.test(text) && !mentionsTimeRate(text) &&
    [business.phone, business.email, business.name, "## Services", "## Cities"].every(s => text.includes(s)) &&
    ["/", "/services/", "/contact/", "/services/service-areas/", "/handyman-denver/"].every(p => links.includes(site + p)) &&
    links.every(url => url.startsWith(site + "/") && paths.includes(url.slice(site.length)));
}

export function mapsValid(documents: Map<string, string>, paths: string[]) {
  try {
    const index = parseSitemap(documents.get(files[2]!) ?? "");
    const names = files.slice(3);
    const exact = (a: string[], b: string[]) => a.length === b.length &&
      new Set(a).size === a.length && b.every(path => a.includes(site + path));
    if (index.kind !== "index" || !exact(index.locations, names)) return false;
    const locations = [];
    for (const name of names) {
      const map = parseSitemap(documents.get(name) ?? "");
      if (map.kind !== "urls") return false;
      locations.push(...map.locations);
    }
    return exact(locations, paths.filter(listed));
  } catch { return false; }
}

export function directRedirect(status: number, location: string | null, origin: string, expected: string) {
  return status === 301 && !!location && URL.parse(location, origin)?.href === origin + expected;
}
