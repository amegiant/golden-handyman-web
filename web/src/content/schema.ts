import type { HomeAndConstructionBusiness } from "schema-dts";
import { business } from "@/config/business";
import type { SitePage } from "./types";

type Node = Record<string, unknown>;
type SiteGraph = { "@context": "https://schema.org"; "@graph": Node[] };

function provider(area: string) {
  const { legalName, address, tel, origin, hours } = business;
  return {
    "@type": "HomeAndConstructionBusiness",
    "@id": origin + "/#tgh-localbusiness",
    name: legalName, legalName,
    url: origin + "/",
    telephone: tel.slice(4),
    address: {
      "@type": "PostalAddress",
      streetAddress: address.street,
      addressLocality: address.city,
      addressRegion: address.state,
      postalCode: address.zip,
      addressCountry: "US",
    },
    openingHours: hours.schema,
    areaServed: area,
  } satisfies HomeAndConstructionBusiness;
}

// Retain the identifiers, links, dates, wording and fields in the reviewed
// graph. Only enrich the existing provider and classify articles as blog posts.
export function pageGraph(page: SitePage): SiteGraph {
  const local = provider(page.city ?? business.address.city);
  const service = page.schema.find(node => node["@type"] === "Service");
  const providerId = (service?.provider as Node | undefined)?.["@id"];
  const hasLocal = page.schema.some(node => node["@id"] === local["@id"]);
  const usesLocal = hasLocal || providerId === local["@id"];
  const details = { ...local, areaServed: service?.areaServed ?? local.areaServed };
  const graph: Node[] = page.schema.map(node => {
    if (node["@id"] === local["@id"]) return { ...details, ...node };
    if (!usesLocal && node["@type"] === "Organization") {
      return { ...details, ...node, "@type": ["Organization", local["@type"]] };
    }
    if (node["@type"] === "Article") return { ...node, "@type": ["Article", "BlogPosting"] };
    return node;
  });
  if (usesLocal && !hasLocal) graph.push(details);
  return { "@context": "https://schema.org", "@graph": graph };
}

export function serializeGraph(graph: SiteGraph) {
  return JSON.stringify(graph).replaceAll("<", "\\u003c");
}
