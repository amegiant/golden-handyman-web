import { load } from "cheerio";
import { internalUrl } from "./urls.ts";

export type PageContent = {
  title: string;
  description: string | null;
  canonical: string | null;
  robots: string | null;
  openGraph: Record<string, string[]>;
  twitter: Record<string, string[]>;
  headings: { level: 1 | 2 | 3; text: string }[];
  mainText: string;
  jsonLd: unknown[];
  invalidJsonLd: number;
  images: { src: string; alt: string | null }[];
  internalLinks: string[];
  linkedImages: string[];
};

export function parseSitemap(xml: string): {
  kind: "index" | "urls";
  locations: string[];
} {
  const $ = load(xml, { xml: true });
  const root = $.root().children();

  // Resolve namespaces on each element. An image:loc is never a page URL.
  function matches(element: typeof root, name: string): boolean {
    const parts = element[0]?.name.split(":");
    if (!parts || parts.pop() !== name || parts.length > 1) return false;
    const attribute = parts.length ? "xmlns:" + parts[0] : "xmlns";
    for (let node = element; node.length; node = node.parent()) {
      const namespace = node.attr(attribute);
      if (namespace !== undefined) {
        return /^https?:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9$/.test(namespace);
      }
    }
    return parts.length === 0;
  }

  const index = matches(root, "sitemapindex");
  if (root.length !== 1 || (!index && !matches(root, "urlset"))) {
    throw new Error("Expected a sitemap index or URL set");
  }
  const locations: string[] = [];
  for (const entry of root.children()) {
    if (!matches($(entry), index ? "sitemap" : "url")) continue;
    const loc = $(entry).children().filter((_, child) => matches($(child), "loc"));
    const value = loc.text().trim();
    if (loc.length !== 1 || !value) throw new Error("Expected one nonempty sitemap loc");
    locations.push(value);
  }
  return { kind: index ? "index" : "urls", locations };
}

function resourceUrl(value: string | undefined, base: string): string | null {
  if (!value?.trim()) return null;
  const url = URL.parse(value, base);
  if (!url || !["http:", "https:"].includes(url.protocol)) return null;
  url.username = "";
  url.password = "";
  url.search = "";
  url.hash = "";
  return url.href;
}

// Preserve inline art and the public image transforms needed by CDNs.
// URLs are recorded as data only. The crawler never fetches these resources.
function imageUrl(value: string | undefined, base: string): string | null {
  if (!value) return null;
  if (/^data:image\/(?:png|jpeg|gif|webp|avif|svg\+xml);base64,[a-z0-9+/]+={0,2}$/i.test(value)) {
    return value;
  }
  const clean = resourceUrl(value, base);
  if (!clean) return null;
  const result = new URL(clean);
  for (const [name, param] of new URL(value, base).searchParams) {
    if (/^(?:w|h|width|height|wid|hei|q|quality|v|version|scl|fmt|format|auto|crop|fit|optimize)$/.test(name)
      && /^[a-z0-9.,_-]{1,32}$/i.test(param)) {
      result.searchParams.append(name, param);
    } else if (name === "url") {
      const source = resourceUrl(param, clean);
      if (source) result.searchParams.set(name, param.startsWith("/") && !param.startsWith("//")
        ? new URL(source).pathname : source);
    }
  }
  return result.href;
}

function metadataValue(key: string, value: string, base: string): string {
  // Preserve schema identifiers such as #organization. Strip credentials and
  // arbitrary query strings from URLs even when they occur inside JSON-LD.
  const urlField = /(?:^|:)(?:url|urlTemplate|contentUrl|@id|image|logo|audio|video|player|stream|secure_url)$/i;
  if (!/^(?:https?:)?\/\//i.test(value.trim()) && !urlField.test(key)) return value;
  if (!/[?@]/.test(value)) return value;
  const url = URL.parse(value, base);
  if (!url || !["http:", "https:"].includes(url.protocol)) return "";
  url.username = "";
  url.password = "";
  // Yoast's literal placeholder is part of SearchAction, not a user's query.
  const searchTemplate = key === "urlTemplate" && url.search === "?s={search_term_string}";
  const avatarOptions = url.origin === "https://secure.gravatar.com"
    && url.pathname.startsWith("/avatar/")
    && /^\?s=\d{1,4}&d=mm&r=g$/.test(url.search);
  if (!searchTemplate && !avatarOptions) url.search = "";
  if (!/^#[\w-]+$/.test(url.hash)) url.hash = "";
  return url.href;
}

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

export function parsePage(html: string, finalUrl: string): PageContent {
  const $ = load(html);
  const origin = new URL(finalUrl).origin;
  const base = resourceUrl($("base[href]").first().attr("href"), finalUrl) ?? finalUrl;
  const canonical = $("link[rel]").filter((_, el) =>
    ($(el).attr("rel") ?? "").toLowerCase().split(/\s+/).includes("canonical"),
  ).first();
  const result: PageContent = {
    title: $("head > title").first().text().trim(),
    description: null,
    canonical: resourceUrl(canonical.attr("href"), base),
    robots: null,
    openGraph: {},
    twitter: {},
    headings: [],
    mainText: "",
    jsonLd: [],
    invalidJsonLd: 0,
    images: [],
    internalLinks: [],
    linkedImages: [],
  };

  for (const el of $("meta[content]")) {
    const key = (el.attribs.property ?? el.attribs.name ?? "").trim().toLowerCase();
    const value = metadataValue(key, el.attribs.content ?? "", base);
    if (key === "description") result.description ??= value;
    if (key === "robots") result.robots ??= value;
    if (key.startsWith("og:")) (result.openGraph[key] ??= []).push(value);
    if (key.startsWith("twitter:")) (result.twitter[key] ??= []).push(value);
  }
  for (const el of $("script[type]")) {
    const mime = el.attribs.type?.split(";")[0]?.trim().toLowerCase();
    if (mime !== "application/ld+json") continue;
    try {
      result.jsonLd.push(JSON.parse($(el).text(), (key: string, value: unknown) =>
        typeof value === "string" ? metadataValue(key, value, base) : value,
      ));
    } catch {
      result.invalidJsonLd++;
    }
  }
  $("script, style, template, noscript, svg").remove();
  $("br").replaceWith(" ");
  $("a + a, strong + small, button + button").before(" ");
  for (const el of $("h1, h2, h3")) {
    result.headings.push({
      level: Number(el.name[1]) as 1 | 2 | 3,
      text: normalize($(el).text()),
    });
  }
  for (const { attribs } of $("img, video[poster]")) {
    const sources = [attribs["data-lazy-src"], attribs["data-src"], attribs["data-original"],
      attribs.poster, attribs.src, attribs.srcset?.trim().split(/[\s,]/)[0]];
    for (const value of sources) {
      const src = imageUrl(value, base);
      if (!src) continue;
      result.images.push({ src, alt: attribs.alt ?? null });
      break;
    }
  }
  const links = new Set<string>();
  const linkedImages = new Set<string>();
  for (const el of $("a[href], area[href]")) {
    const href = el.attribs.href ?? "";
    const link = internalUrl(href, base, origin);
    if (link) links.add(link);
    else {
      const image = URL.parse(href, base);
      if (image?.origin === origin && /\.(?:png|jpe?g|gif|webp|svg|avif)$/i.test(image.pathname)) {
        linkedImages.add(origin + image.pathname);
      }
    }
  }
  result.internalLinks = [...links];
  result.linkedImages = [...linkedImages];

  // Insert boundaries only around blocks so inline punctuation stays intact.
  const main = $('main, [role="main"]').first();
  if (!main.length) {
    $("body > header, body > footer, .elementor-location-header, .elementor-location-footer").remove();
  }
  const content = main.length ? main : $("body");
  content.find('nav, [role="navigation"]').remove();
  // A collapsed FAQ panel can be hidden initially but still contain the answer.
  const panels = new Set(content.find("[aria-controls]").toArray().flatMap(
    (el) => el.attribs["aria-controls"]?.split(/\s+/) ?? [],
  ));
  for (const el of content.find('[hidden], [aria-hidden="true"]')) {
    if (el.attribs.id && panels.has(el.attribs.id)) continue;
    if ($(el).closest('details, [itemprop="acceptedAnswer"], [class*="accordion"], [class*="faq"]').length) continue;
    $(el).remove();
  }
  content.find("article, aside, blockquote, dd, details, div, dl, dt, figcaption, figure, " +
    "h1, h2, h3, h4, h5, h6, li, option, p, pre, section, summary, td, th, tr").before(" ").after(" ");
  result.mainText = normalize(content.text());
  return result;
}
