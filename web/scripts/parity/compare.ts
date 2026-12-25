import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import type { Page } from "../inventory/crawl.ts";
import type { PageContent } from "../inventory/parse.ts";
import { site } from "../inventory/request.ts";
import { compareSchema, explainFaq } from "./schema.ts";
import { priceComparison } from "../pricing-change.ts";
import { business, warrantyHeading } from "../../src/config/business.ts";

export type Manifest = Record<string, { src: string; webp?: string }>;

function imagePath(src: string, media: Manifest) {
  if (src.startsWith("data:image/")) {
    const id = "inline:" + createHash("sha256").update(src).digest("hex");
    return media[id]?.src ?? id;
  }
  const url = new URL(src, site);
  return url.origin === site ? url.pathname : url.origin + url.pathname;
}

function compareImages(old: PageContent["images"], next: PageContent["images"], media: Manifest) {
  const images = next.map(image => ({ key: imagePath(image.src, media), alt: image.alt }));
  const changed: number[] = [];
  const missing: number[] = [];
  const external: number[] = [];
  let widget = 0;
  let posters = 0;
  const labeled = new Set(old.filter(i => i.alt !== null).map(i => i.src));
  old.forEach(({ src, alt }, i) => {
    if (alt === null && labeled.has(src)) {
      // A video poster has no alt of its own. Its actual fallback img is
      // checked separately below, including the exact empty string.
      posters++;
      return;
    }
    const key = imagePath(src, media);
    const matches = (candidate: string) =>
      key === candidate || media[key]?.src === candidate || media[key]?.webp === candidate;
    const index = images.findIndex(entry => matches(entry.key) && entry.alt === alt);
    if (index >= 0) {
      images.splice(index, 1);
      return;
    }
    const other = images.findIndex(entry => matches(entry.key));
    if (other >= 0) {
      changed.push(i + 1);
      images.splice(other, 1);
    } else if (["cdn.trustindex.io", "lh3.googleusercontent.com", "secure.gravatar.com"].includes(URL.parse(src)?.hostname ?? "")) {
      widget++;
    } else if (key.startsWith("https://") || key.startsWith("http://")) {
      external.push(i + 1);
    } else {
      missing.push(i + 1);
    }
  });
  return {
    before: old.length, after: next.length, missing, external, changed, widget, posters,
    withoutAlt: next.filter(img => img.alt === null).length,
  };
}

function ordered(old: PageContent["headings"], next: PageContent["headings"]) {
  let position = 0;
  for (const heading of next) {
    if (isDeepStrictEqual(old[position], heading)) position++;
  }
  return position === old.length;
}

const count = (text: string) => text.match(/\S+/gu)?.length ?? 0;

export function comparePage(reference: Page, status: number, current: PageContent | null, media: Manifest) {
  const path = new URL(reference.url).pathname;
  const failures: string[] = [];
  const before = reference.content;
  if (reference.status !== status || status !== 200) failures.push("status");
  const base = { path, oldStatus: reference.status, status, failures };
  if (!before || !current) {
    failures.push(!before ? "source document" : "target document");
    return base;
  }
  for (const key of ["title", "description", "canonical", "robots", "openGraph", "twitter"] as const) {
    if (!isDeepStrictEqual(before[key], current[key])) failures.push(key);
  }
  const h1 = (p: PageContent) => p.headings.filter(h => h.level === 1);
  const price = priceComparison(path, before, current);
  if (price.issue) failures.push("time-based pricing");
  const sections = (headings: PageContent["headings"]) => headings.filter(h => h.level !== 1);
  if (!isDeepStrictEqual(h1(before), h1(current))) failures.push("H1");
  // Only the original TV duration heading has an approved replacement.
  // Keep the level, position and every other heading under the ordinary check.
  const tv = path === "/tv-mounting-in-the-denver-area/";
  const expected = price.headings.map(heading => tv && heading.level === 2 && heading.text === "30-day workmanship guarantee"
    ? { ...heading, text: warrantyHeading } : heading);
  if (!ordered(sections(expected), sections(current.headings))) failures.push("H2/H3");
  const oldTerm = /30-day (?:workmanship guarantee|quality guarantee|guarantee on all services)/i;
  const changed = oldTerm.test(before.mainText);
  const warrantyIssue = oldTerm.test(current.mainText) || (changed && (
    !current.mainText.includes(path === "/about/" ? business.warranty.general : business.warranty.duration) ||
    (tv && !current.mainText.includes(business.warranty.maximum))));
  if (warrantyIssue) failures.push("workmanship guarantee");
  const words = { before: count(before.mainText), after: count(current.mainText) };
  if (words.after < words.before) failures.push("words");
  const absent = (items: string[], targets: string[]) => {
    const available = new Set(targets);
    return items.flatMap((item, i) => available.has(item) ? [] : [i + 1]);
  };
  const links = absent(before.internalLinks, current.internalLinks);
  if (links.length) failures.push("internal links");
  const linkedImages = absent(before.linkedImages, current.linkedImages);
  if (linkedImages.length) failures.push("linked images");
  const schema = compareSchema(price.graph, current.jsonLd);
  if (schema.missing.length || schema.changed.length || schema.duplicateIds || schema.contextChanged ||
      before.invalidJsonLd || current.invalidJsonLd) failures.push("JSON-LD");
  const faq = explainFaq(price.graph, current.jsonLd, current.mainText);
  const revised = price.allowed.includes("FAQPage") ? 1 : 0;
  faq.exact -= revised;
  const images = compareImages(before.images, current.images, media);
  if (images.missing.length) failures.push("local images");
  if (images.external.length) failures.push("external images");
  if (images.changed.length || images.withoutAlt) failures.push("alt");
  return { ...base, words, links, linkedImages, schema, faq: { ...faq, revised }, images,
    priceChanges: price.allowed, warrantyChange: changed && !warrantyIssue };
}

export type Comparison = ReturnType<typeof comparePage>;
