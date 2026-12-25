import type { HomeAndConstructionBusiness } from "schema-dts";
import { business } from "@/config/business";
import type { Question, SitePage } from "./types";
import { prepareDocument } from "./document";
import { visibleQuestions } from "./questions";
import { serviceCities } from "./service-cities";

type Node = Record<string, unknown>;
type SiteGraph = { "@context": "https://schema.org"; "@graph": Node[] };

// The owner asked on December 24, 2026 to name every city with its own page,
// Denver first. A city page keeps its own city.
const cities = serviceCities.toSorted((a, b) => Number(b.city === "Denver") - Number(a.city === "Denver")).map(({ city }) => ({
  "@type": "City" as const, name: city, containedInPlace: { "@type": "State" as const, name: "Colorado" },
}));

function provider(area: string | typeof cities) {
  const { legalName, address, tel, origin, hours, profiles } = business;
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
    sameAs: [...profiles],
    areaServed: area,
  } satisfies HomeAndConstructionBusiness;
}

// Keep imported IDs and historical metadata. Build the public FAQ from the
// rendered body so a stale plugin-only claim cannot turn into a public answer.
export function pageGraph(page: SitePage, questions = visibleQuestions(prepareDocument(page))): SiteGraph {
  const local = provider(page.city ?? cities);
  const service = page.schema.find(node => node["@type"] === "Service");
  const providerId = (service?.provider as Node | undefined)?.["@id"];
  const hasLocal = page.schema.some(node => node["@id"] === local["@id"]);
  const usesLocal = hasLocal || providerId === local["@id"];
  const details = { ...local, areaServed: page.city ? service?.areaServed ?? local.areaServed : local.areaServed };
  const graph: Node[] = page.schema.filter(node => node["@type"] !== "FAQPage").map(node => {
    if (node["@id"] === local["@id"]) return { ...details, ...node };
    if (!usesLocal && node["@type"] === "Organization") {
      return { ...details, ...node, "@type": ["Organization", local["@type"]] };
    }
    if (node["@type"] === "Service" && !page.city) return { ...node, areaServed: cities };
    if (node["@type"] === "Service" && page.city && !node.description) {
      return { ...node, description: page.description };
    }
    if (node["@type"] === "Article") return { ...node, "@type": ["Article", "BlogPosting"] };
    return node;
  });
  if (usesLocal && !hasLocal) graph.push(details);
  // Some imported area pages describe the service in the body but have
  // only the site-wide organization in JSON-LD. Link to that same provider.
  // A service area does not establish an office or address in that place.
  if (page.kind === "city" && page.city && !service) {
    const company = graph.find(entry => [entry["@type"]].flat().includes(local["@type"]));
    if (typeof company?.["@id"] === "string") {
      graph.push({
        "@type": "Service", "@id": page.canonical + "#service", url: page.canonical,
        name: page.h1 ?? page.heading, serviceType: "Handyman services", description: page.description,
        areaServed: { "@type": "Place", name: page.city + ", CO" },
        provider: { "@id": company["@id"] },
      });
    }
  }
  if (questions.length) {
    const original = page.schema.find(node => node["@type"] === "FAQPage");
    graph.push({
      "@type": "FAQPage", "@id": page.canonical + "#faq", ...original,
      mainEntity: questions.map(({ question, answer }: Question) => ({
        "@type": "Question", name: question,
        acceptedAnswer: { "@type": "Answer", text: answer },
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

export function auxiliaryGraph(path: string, name: string, description?: string,
  faq: Question[] = [], modified?: string): SiteGraph {
  const url = business.origin + path;
  const local = provider(cities);
  return {
    "@context": "https://schema.org",
    "@graph": [
      local,
      {
        "@type": "WebPage", "@id": url, url, name, description, ...(modified ? { dateModified: modified } : {}),
        publisher: { "@id": local["@id"] }, breadcrumb: { "@id": url + "#breadcrumb" },
      },
      {
        "@type": "BreadcrumbList", "@id": url + "#breadcrumb",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: business.origin + "/" },
          { "@type": "ListItem", position: 2, name, item: url },
        ],
      },
      ...(faq.length ? [{
        "@type": "FAQPage", "@id": url + "#faq",
        mainEntity: faq.map(({ question, answer }) => ({
          "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer },
        })),
      }] : []),
    ],
  };
}

export function serializeGraph(graph: SiteGraph) {
  return JSON.stringify(graph).replaceAll("<", "\\u003c");
}
