import type { Graph, HomeAndConstructionBusiness, Thing } from "schema-dts";
import { business } from "@/config/business";
import { isService, type PageKind, type SitePage } from "./types";

const url = (path: string) => new URL(path, business.origin).href;

function provider(area: string) {
  const { name, legalName, address, tel, origin, hours } = business;
  return {
    "@type": "HomeAndConstructionBusiness",
    "@id": url("/#business"),
    name, legalName,
    url: origin,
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

export function pageGraph(page: SitePage): Graph {
  const area = page.city ?? business.address.city;
  const serviceProvider = provider(area);
  const pageUrl = url(page.path);
  const types: Partial<Record<PageKind, "AboutPage" | "ContactPage" | "ImageGallery" | "CollectionPage">> = {
    about: "AboutPage", contact: "ContactPage", gallery: "ImageGallery",
    category: "CollectionPage", blog: "CollectionPage", directory: "CollectionPage",
  };
  const documentType = types[page.kind] ?? "WebPage";
  const graph: Thing[] = [
    serviceProvider,
    {
      "@type": documentType,
      "@id": pageUrl + "#webpage",
      url: pageUrl,
      name: page.title,
      description: page.description,
      inLanguage: "en-US",
    },
  ];
  if (page.crumbs.length > 1) graph.push({
    "@type": "BreadcrumbList",
    "@id": pageUrl + "#breadcrumbs",
    itemListElement: page.crumbs.map(({ label, href }, i) => ({
      "@type": "ListItem", name: label, position: i + 1, item: url(href),
    })),
  });
  if (isService(page.kind)) graph.push({
    "@type": "Service",
    "@id": pageUrl + "#service",
    name: page.heading,
    description: page.description,
    areaServed: area,
    provider: { "@id": serviceProvider["@id"] },
    url: pageUrl,
  });
  if (page.faq.length) graph.push({
    "@type": "FAQPage",
    "@id": pageUrl + "#faq",
    mainEntity: page.faq.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  });
  if (page.kind === "article") graph.push({
    "@type": "BlogPosting", "@id": pageUrl + "#article",
    headline: page.heading,
    description: page.description,
    datePublished: page.published,
    url: pageUrl,
    author: { "@id": serviceProvider["@id"] },
    mainEntityOfPage: { "@id": pageUrl + "#webpage" },
  });
  return { "@context": "https://schema.org", "@graph": graph };
}

export function serializeGraph(graph: Graph) {
  return JSON.stringify(graph).replaceAll("<", "\\u003c");
}
