import type { Cheerio, CheerioAPI } from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { Text } from "domhandler";
import { mentionsTimeRate } from "../lib/price-policy.ts";
import { compact } from "./questions.ts";
import { utcStamp } from "./revisions.ts";
import type { Question, SitePage } from "./types";

// The owner edits pages in the CRM. Each change names the text in this
// repository that it replaces, so a page always starts from its own file and a
// change whose original text is gone is left out.
export type TextEdit = { was: string; now: string };
export type PhotoEdit = { was: string; id: string; alt: string; width: number; height: number };
export type PageEdits = {
  version: string;
  modified: string;
  title: string | null;
  description: string | null;
  texts: TextEdit[];
  faq: Question[];
  photos: PhotoEdit[];
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const line = (value: unknown, max: number): value is string =>
  typeof value === "string" && !!value.trim() && value.length <= max && !/[\p{Cc}<>]/u.test(value) && !mentionsTimeRate(value);

/** Only checked plain text and known photo sizes reach a page. */
export function pageEdits(value: unknown): (PageEdits & { path: string }) | undefined {
  if (!isRecord(value)) return;
  const { path, version, modified, title, description, texts, faq, photos } = value;
  if (typeof path !== "string" || !/^\/(?:[a-z0-9-]+\/)*$/.test(path) || typeof version !== "string" ||
      !/^[a-z0-9]{1,64}$/i.test(version) || !utcStamp(modified) || !Array.isArray(texts) || !Array.isArray(faq) ||
      !Array.isArray(photos) || (title !== null && !line(title, 200)) || (description !== null && !line(description, 400))) return;
  return {
    path, version, modified, title, description,
    texts: texts.slice(0, 300).flatMap(item => isRecord(item) && typeof item.was === "string" && line(item.now, 4000)
      ? [{ was: item.was, now: compact(item.now) }] : []),
    faq: faq.slice(0, 30).flatMap(item => isRecord(item) && line(item.question, 300) && line(item.answer, 4000) &&
      item.question.trim().endsWith("?") ? [{ question: compact(item.question), answer: compact(item.answer) }] : []),
    photos: photos.slice(0, 60).flatMap(item => isRecord(item) && typeof item.was === "string" &&
      typeof item.id === "string" && /^[a-f0-9]{64}$/.test(item.id) && line(item.alt, 300) &&
      Number.isInteger(item.width) && Number.isInteger(item.height)
      ? [{ was: item.was, id: item.id, alt: compact(item.alt), width: Number(item.width), height: Number(item.height) }] : []),
  };
}

export const photoAddress = (id: string) => "/media/photo/" + id + ".webp";

const lines = "h1,h2,h3,h4,h5,h6,p,li,summary,dt,dd,figcaption";
// Reviews are quotes, and forms and buttons belong to the template.
const fixed = [
  "blockquote", "form", "nav", "button", "script", "style", "noscript", "template", "[hidden]", "[aria-hidden=true]",
  "#gh-google-reviews", ".source-reviews", ".gh-service-request", ".gh-actions", ".gh-breadcrumb", ".gh-page-contents",
  ".entry-meta", ".post-navigation", ".page-crumbs", ".trust", ".gh-hero-trust",
].join(",");
const questionTitle = /\b(?:faq|faqs|questions?)\b/i;

function textBlocks($: CheerioAPI): Cheerio<Element>[] {
  return $(lines).toArray().map(node => $(node)).filter(el => {
    if (el.find(lines).length || el.closest(fixed).length) return false;
    const text = compact(el.text());
    // The FAQ is found by its title. A line that is only a link keeps its label.
    return !!text && !(el.is("h2") && questionTitle.test(text)) && compact(el.find("a").text()) !== text;
  });
}

export const linkLabels = ($: CheerioAPI, el: Cheerio<Element>) =>
  el.find("a").toArray().map(node => compact($(node).text())).filter(Boolean);

/** The changed words when they all stand inside one marked part, such as bold. */
function changeInside($: CheerioAPI, el: Cheerio<Element>, text: string) {
  const old = compact(el.text());
  const most = Math.min(old.length, text.length);
  let start = 0;
  while (start < most && old[start] === text[start]) start++;
  let end = 0;
  while (end < most - start && old.at(-1 - end) === text.at(-1 - end)) end++;
  let from = 0;
  for (const node of el.children().toArray()) {
    const label = compact($(node).text());
    const at = label ? old.indexOf(label, from) : -1;
    if (at < 0) continue;
    from = at + label.length;
    if (at <= start && from >= old.length - end && node.name !== "a")
      return { part: $(node), text: text.slice(at, text.length - (old.length - from)) };
  }
}

// Links keep their address and label. Bold words stay bold while they are
// still there, also when a part of them changes. Text from an editor is never
// read as markup.
function replaceText($: CheerioAPI, el: Cheerio<Element>, text: string): boolean {
  const inside = changeInside($, el, text);
  if (inside && compact(inside.text) === inside.text && inside.text) {
    if (!replaceText($, inside.part, inside.text)) return false;
    if (compact(el.text()) === text) return true;
  }
  const content: AnyNode[] = [];
  let rest = text;
  for (const child of el.contents().toArray()) {
    if (child.type !== "tag" || child.name === "br") continue;
    const label = compact($(child).text());
    if (!label) {
      content.push(child);
      continue;
    }
    const index = rest.indexOf(label);
    if (index < 0) {
      if (child.name === "a" || $(child).find("a").length) return false;
      continue;
    }
    content.push(new Text(rest.slice(0, index)), child);
    rest = rest.slice(index + label.length);
  }
  content.push(new Text(rest));
  el.empty().append(content);
  return true;
}

export function applyEdits($: CheerioAPI, { texts, faq, photos }: PageEdits) {
  const changes = new Map(texts.map(({ was, now }) => [was, now]));
  for (const el of textBlocks($)) {
    const now = changes.get(compact(el.text()));
    if (now) replaceText($, el, now);
  }
  for (const { was, id, alt, width, height } of photos) {
    $("img").filter((_, node) => node.attribs.src === was).each((_, node) => {
      const img = $(node);
      img.siblings("source").remove();
      img.attr({ src: photoAddress(id), alt, width: String(width), height: String(height) }).removeAttr("srcset sizes style");
    });
    $("[data-full]").filter((_, node) => node.attribs["data-full"] === was).attr("data-full", photoAddress(id));
  }
  if (faq.length) addQuestions($, faq);
}

// New questions follow the last one on the page and copy how it is built.
function addQuestions($: CheerioAPI, faq: Question[]) {
  const details = $("details:has(> summary)").filter((_, node) =>
    compact($(node).children("summary").text()).endsWith("?") && !!$(node).children("p").length).last();
  const heading = $("h2").filter((_, node) => questionTitle.test(compact($(node).text()))).last();
  const prompt = heading.nextAll("h3").filter((_, node) => compact($(node).text()).endsWith("?")).last();
  const nested = heading.parent().find("h3").filter((_, node) => compact($(node).text()).endsWith("?")).last();
  const last = details.length ? details : (prompt.length ? prompt : nested).next("p");
  const nodes = faq.flatMap(({ question, answer }): Cheerio<Element>[] => {
    const lines = [$(details.length ? "<summary>" : "<h3>").text(question), $("<p>").text(answer)] as Cheerio<Element>[];
    return details.length ? [($("<details>") as Cheerio<Element>).append(...lines)] : lines;
  });
  if (last.length) {
    let place = last;
    for (const node of nodes) {
      place.after(node);
      place = node;
    }
  } else $.root().append($('<section class="shell"><h2>Frequently asked questions</h2></section>').append(...nodes));
}

/** The copy outside the page file, such as the short introduction of a service. */
export function editedText(text: string, edits?: PageEdits) {
  return edits?.texts.find(({ was }) => was === compact(text))?.now ?? text;
}

export function withCopy(page: SitePage, { title, description, h1, modified }: {
  title: string; description: string; h1: string | null; modified: string;
}): SitePage {
  const openGraph = { ...page.openGraph };
  const twitter = { ...page.twitter };
  for (const [key, value] of [["title", title], ["description", description]] as const) {
    if (value === page[key]) continue;
    openGraph["og:" + key] = [value];
    if (twitter["twitter:" + key]) twitter["twitter:" + key] = [value];
  }
  const schema = page.schema.map(node => {
    if (node["@type"] === "WebPage" || node["@type"] === "CollectionPage") return {
      ...node, dateModified: modified,
      ...(title === page.title ? {} : { name: title }),
      ...(description === page.description ? {} : { description }),
    };
    if (node["@type"] === "Article") return {
      ...node, dateModified: modified, ...(h1 && h1 !== page.h1 ? { headline: h1 } : {}),
      ...(description === page.description ? {} : { description }),
    };
    return node;
  });
  return { ...page, title, description, openGraph, twitter, schema };
}

export function withEdits(page: SitePage, edits?: PageEdits): SitePage {
  if (!edits) return page;
  const original = compact(page.h1 ?? "");
  const h1 = edits.texts.find(({ was }) => original && was === original)?.now;
  return {
    ...withCopy(page, {
      title: edits.title ?? page.title, description: edits.description ?? page.description,
      h1: h1 ?? page.h1, modified: edits.modified,
    }),
    ...(h1 ? { h1, heading: h1 } : {}),
    edits,
  };
}

export type CopyBlock = { section: string; tag: string; text: string; links: string[] };

/** Editable lines in page order. A line that repeats is edited once, everywhere. */
export function listBlocks($: CheerioAPI, start = ""): CopyBlock[] {
  let section = start;
  return textBlocks($).map(el => {
    const text = compact(el.text());
    const tag = el.prop("tagName")!.toLowerCase();
    if (tag === "h1" || tag === "h2") section = text;
    return { section, tag, text, links: linkLabels($, el) };
  });
}
