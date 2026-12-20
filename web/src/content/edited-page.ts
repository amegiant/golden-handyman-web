import { prepareDocument } from "./document.ts";
import { compact, visibleQuestions } from "./questions.ts";
import { replay, type Publication, type Revision } from "./revisions.ts";
import type { SitePage } from "./types";

export function visibleCopy(page: SitePage): Revision {
  const $ = prepareDocument(page);
  return {
    path: page.path, title: page.title, description: page.description,
    h1: compact($("h1").text()) || null, faq: visibleQuestions($), modified: page.editorial?.modified,
  };
}

export function editedPage(page: SitePage, records: Publication[]): SitePage {
  if (!records.some(item => item.path === page.path)) return page;
  const original = visibleCopy(page);
  const { title, description, h1, faq, modified } = replay(original, records);
  if (!modified) throw new Error("A publication needs a revision date");
  const openGraph = { ...page.openGraph };
  const twitter = { ...page.twitter };
  for (const [key, value] of [["title", title], ["description", description]] as const) {
    if (value === original[key]) continue;
    openGraph["og:" + key] = [value];
    if (twitter["twitter:" + key]) twitter["twitter:" + key] = [value];
  }
  const schema = page.schema.map(node => {
    if (node["@type"] === "WebPage" || node["@type"] === "CollectionPage") {
      return {
        ...node, dateModified: modified,
        ...(title === original.title ? {} : { name: title }),
        ...(description === original.description ? {} : { description }),
      };
    }
    if (node["@type"] === "Article") return {
      ...node, dateModified: modified, ...(h1 && h1 !== original.h1 ? { headline: h1 } : {}),
      ...(description === original.description ? {} : { description }),
    };
    return node;
  });
  return {
    ...page, title, description, h1, heading: h1 ?? page.heading, faq, openGraph, twitter, schema,
    editorial: { h1, faq, modified },
  };
}
