import { load } from "cheerio";
import { renderMarkdown } from "./public-html";
import type { SitePage } from "./types";
import { prepareUsability } from "./usability";

export function prepareDocument(page: SitePage) {
  const $ = load(renderMarkdown(page.body), null, false);
  $("br").before(" ");
  prepareUsability($, page);
  return $;
}
