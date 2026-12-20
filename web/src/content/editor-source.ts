import { business } from "../config/business.ts";
import { getPage } from "./pages.ts";
import { publications } from "./publications.ts";
import { editedPage, visibleCopy } from "./edited-page.ts";
import { EditorialError, publish, replay, type Revision } from "./revisions.ts";

export const partnerSource: Revision = {
  path: "/partners/", title: "Partners | " + business.name,
  description: "Partnership inquiries for real estate agents, property managers, trades and suppliers in the Denver area.",
  h1: "Our partners", faq: [],
};

export function editorSource(path: string): Revision {
  if (path === partnerSource.path) return replay(partnerSource, publications);
  const page = getPage(path);
  if (!page) throw new EditorialError("Choose a public page.");
  return visibleCopy(page);
}

// Simulate the actual renderer before accepting a draft or a PR file.
// This function cannot write or activate anything.
export function checkReview(path: string, input: unknown, now: Date) {
  const current = editorSource(path);
  const record = publish(current, input, now);
  if (path === partnerSource.path) replay(current, [record]);
  else visibleCopy(editedPage(getPage(path)!, [record]));
  return record;
}
