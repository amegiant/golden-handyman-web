import { business } from "../../src/config/business.ts";
import type { PageKind } from "../../src/content/types.ts";

const fixed: Record<string, PageKind> = {
  "/": "home", "/services/": "directory", "/services/service-areas/": "areas",
  "/tv-mounting-in-the-denver-area/": "tv", "/gallery/": "gallery", "/about/": "about",
  "/contact/": "contact", "/book-online/": "booking", "/blog/": "blog",
  "/privacy/": "privacy", "/terms/": "terms",
};

export function pageKind(path: string): PageKind {
  if (fixed[path]) return fixed[path];
  const parts = path.split("/").filter(Boolean);
  if (path.startsWith("/handyman-")) return "city";
  if (path.startsWith("/services/service-areas/")) return parts.length === 3 ? "city" : "city-service";
  if (path.startsWith("/services/")) return parts.length === 2 && path !== "/services/drywall-repair/" ? "section" : "service";
  if (path.startsWith("/tv-mounting-in-the-denver-area/")) return "brand";
  if (path.startsWith("/category/")) return "category";
  if (/^\/\d{4}\/\d{2}\/\d{2}\//.test(path)) return "article";
  throw new Error("No known template for this route");
}

export function cityName(path: string, kind: PageKind) {
  if (kind !== "city" && kind !== "city-service") return;
  const slug = path.startsWith("/handyman-") ? path.slice(10, -1) : path.split("/")[3]!;
  return slug.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");
}

export function replaceContacts(source: string) {
  return source
    .replaceAll(business.tel, "{{business.tel}}")
    .replaceAll(business.phone, "{{business.phone}}")
    .replaceAll(business.address.street, "{{business.street}}")
    .replaceAll(business.address.zip, "{{business.zip}}")
    .replaceAll(business.hours.open, "{{business.open}}")
    .replaceAll(business.hours.closed, "{{business.closed}}")
    .replace(/[a-z0-9._+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, "{{business.email}}");
}

type JsonObject = Record<string, unknown>;
function object(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// The public article byline is the business. Discard account identifiers,
// Gravatar URLs, profile links and any review or member data.
export function publicGraph(raw: unknown[]) {
  const nodes = raw.filter(object).flatMap(root => Array.isArray(root["@graph"])
    ? root["@graph"].filter(object) : [root]);
  const allowed = new Set([
    "Article", "WebPage", "WebSite", "CollectionPage", "ImageObject", "Organization",
    "HomeAndConstructionBusiness", "Service", "FAQPage", "BreadcrumbList", "Person",
  ]);
  const profile = nodes.find(node => node["@type"] === "Person")?.["@id"];
  const author = business.origin + "/#author";
  const graph = nodes.map(node => {
    const type = node["@type"];
    for (const name of Array.isArray(type) ? type : [type]) {
      if (!allowed.has(String(name))) throw new Error("Unreviewed schema type");
    }
    if (type === "Person") {
      if (node.name !== business.name) throw new Error("Review the source byline");
      return { "@type": "Person", "@id": author, name: business.name };
    }
    return node;
  });
  const serialized = JSON.stringify(graph, (key, value: unknown) => {
    if (key === "@id" && profile && value === profile) return author;
    if (["review", "aggregateRating", "member", "sameAs"].includes(key)) return;
    if (typeof value === "string" && /gravatar|\/author\/|\/wp-admin\//i.test(value)) {
      throw new Error("Private profile metadata");
    }
    return value;
  });
  return JSON.parse(serialized) as JsonObject[];
}

export function questions(graph: JsonObject[]) {
  return graph.flatMap(node => node["@type"] === "FAQPage" && Array.isArray(node.mainEntity)
    ? node.mainEntity.filter(object).flatMap(q => {
      if (typeof q.name !== "string" || !object(q.acceptedAnswer) || typeof q.acceptedAnswer.text !== "string") return [];
      return [{ question: q.name, answer: q.acceptedAnswer.text }];
    }) : []);
}
