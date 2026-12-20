import type { CheerioAPI } from "cheerio";
import { business } from "../../src/config/business.ts";
import { compact, visibleQuestions } from "../../src/content/questions.ts";
import { laborPrice } from "../../src/lib/booking.ts";

type Entity = Record<string, unknown>;
const object = (value: unknown): value is Entity => !!value && typeof value === "object" && !Array.isArray(value);
const hasType = (entry: Entity, name: string) => [entry["@type"]].flat().includes(name);
function members(input: unknown): Entity[] {
  if (Array.isArray(input)) return input.flatMap(members);
  if (!object(input)) return [];
  return input["@graph"] ? members(input["@graph"]) : [input];
}

export function offerMatches($: CheerioAPI, docs: unknown[]) {
  const graph = members(docs);
  const services = graph.filter(node => hasType(node, "Service"));
  const offers = graph.filter(node => hasType(node, "Offer"));
  for (const service of services) offers.push(...members(service.offers));
  const prices = $('[data-crm="price"], #pick-a-time strong').filter((_, node) =>
    !$(node).closest("template,[hidden],[aria-hidden=true],noscript").length);
  if (!prices.length || !offers.length) return !prices.length && !offers.length;
  if (offers.length !== 1 || services.length !== 1) return false;
  const offer = offers[0]!;
  const spec = offer.priceSpecification;
  const service = services[0]!;
  if (!hasType(offer, "Offer") || !object(spec) || !hasType(spec, "PriceSpecification") ||
      spec.priceCurrency !== "USD" || typeof spec.minPrice !== "number" || spec.minPrice <= 0 ||
      !Number.isSafeInteger(Math.round(spec.minPrice * 100)) || Math.round(spec.minPrice * 100) / 100 !== spec.minPrice ||
      (offer.price !== undefined && offer.price !== spec.minPrice) ||
      (!service.offers && (!object(offer.itemOffered) || !service["@id"] || offer.itemOffered["@id"] !== service["@id"]))) {
    return false;
  }
  const visible = "from " + laborPrice(Math.round(spec.minPrice * 100)) + ", labor";
  return prices.toArray().every(node => compact($(node).text()).replace(/^Pick a time\s+/, "") === visible);
}

export function faqMatches($: CheerioAPI, docs: unknown[]) {
  const pages = members(docs).filter(node => hasType(node, "FAQPage"));
  const visible = visibleQuestions($);
  if (!visible.length) return !pages.length;
  const items = pages[0]?.mainEntity;
  if (pages.length !== 1 || !Array.isArray(items) || items.length !== visible.length) return false;
  return visible.every(({ question, answer }, i) => {
    const q = items[i];
    return object(q) && hasType(q, "Question") && q.name === question &&
      object(q.acceptedAnswer) && hasType(q.acceptedAnswer, "Answer") && q.acceptedAnswer.text === answer;
  });
}

export function structuredIssues(path: string, $: CheerioAPI, docs: unknown[]) {
  const graph = members(docs);
  const problems: string[] = [];
  const nodes = (type: string) => graph.filter(node => hasType(node, type));
  const local = nodes("HomeAndConstructionBusiness");
  const provider = local[0];
  const address = provider?.address;
  const footer = $("footer.site-footer");
  if (local.length !== 1 || provider?.name !== business.legalName ||
      String(provider?.telephone).replaceAll("-", "") !== business.tel.slice(4) ||
      provider.openingHours !== business.hours.schema || !object(address) ||
      address.streetAddress !== business.address.street || address.postalCode !== business.address.zip ||
      address.addressLocality !== business.address.city || address.addressRegion !== business.address.state ||
      !footer.find("a").toArray().some(node => $(node).attr("href") === business.tel) ||
      ![business.phone, business.address.street, business.address.zip, business.hours.open, business.name]
        .every(value => footer.text().includes(value))) problems.push("business");
  const kind = $("main [data-template]").first().attr("data-template");
  if (!kind) problems.push("template");
  const service = nodes("Service")[0];
  if (service || ["service", "city-service", "tv", "brand"].includes(kind ?? "")) {
    if (!service || nodes("Service").length !== 1 || !service.name || !service.areaServed ||
        service.url !== business.origin + path || !object(service.provider) ||
        service.provider["@id"] !== provider?.["@id"]) problems.push("service");
  }
  if (path !== "/") {
    const trails = nodes("BreadcrumbList");
    const crumbs = trails[0]?.itemListElement;
    if (trails.length !== 1 || !Array.isArray(crumbs) || !crumbs.length || crumbs.some((item, i) =>
      !object(item) || !hasType(item, "ListItem") || !item.name || item.position !== i + 1 ||
      (i === crumbs.length - 1 ? item.item && item.item !== business.origin + path
        : typeof item.item !== "string" || !item.item.startsWith(business.origin + "/")))) problems.push("breadcrumbs");
  }
  if (kind === "article" || /^\/\d{4}\/\d\d\/\d\d\//.test(path)) {
    const article = nodes("BlogPosting");
    if (article.length !== 1 || article[0]!.headline !== compact($("main h1").text()) ||
        !article[0]!.datePublished) problems.push("article");
  }
  if (!faqMatches($, docs)) problems.push("FAQ");
  if (!offerMatches($, docs)) problems.push("Offer");
  return problems;
}
