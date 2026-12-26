import { prepareDocument } from "./document.ts";
import { withCopy } from "./page-edits.ts";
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
  const shown = withCopy({ ...page, h1: original.h1 }, { title, description, h1, modified });
  return {
    ...shown, h1, heading: h1 ?? page.heading, faq,
    editorial: { h1, faq, modified },
  };
}
