import { load, type CheerioAPI, type Cheerio } from "cheerio";
import type { Element, AnyNode } from "domhandler";
import { Text } from "domhandler";
import { renderMarkdown } from "./public-html.ts";
import type { SitePage } from "./types";
import { prepareUsability } from "./usability.ts";
import { compact, questionFields, visibleQuestions } from "./questions.ts";
import { EditorialError } from "./revisions.ts";

// Only plain text is editable. Keep the targets and labels of existing
// anchors and never parse an editor field as markup.
function updateText($: CheerioAPI, node: Cheerio<Element>, text: string) {
  const content: AnyNode[] = [];
  let remaining = text;
  for (const link of node.find("a").toArray()) {
    const label = compact($(link).text());
    const index = remaining.indexOf(label);
    if (!label || index < 0) throw new EditorialError("Keep all existing link labels in the same order.");
    content.push(new Text(remaining.slice(0, index)), $(link).clone().get(0)!);
    remaining = remaining.slice(index + label.length);
  }
  content.push(new Text(remaining));
  node.empty().append(content);
}

function renderEdits($: CheerioAPI, edit: NonNullable<SitePage["editorial"]>) {
  const heading = $("h1");
  if (edit.h1 && !heading.length) $.root().prepend($("<h1>").addClass("shell").text(edit.h1));
  else if (edit.h1 && compact(heading.text()) !== edit.h1) updateText($, heading.first(), edit.h1);
  const original = questionFields($);
  const extra = $('<section class="shell"><h2>Frequently asked questions</h2></section>');
  edit.faq.forEach(({ question, answer }, position) => {
    const old = original[position];
    if (!old) {
      extra.append($("<h3>").text(question), $("<p>").text(answer));
      return;
    }
    if (question !== old.question) updateText($, old.prompt, question);
    if (answer !== old.answer) updateText($, old.paragraph, answer);
  });
  if (edit.faq.length > original.length) $.root().append(extra);
  const result = visibleQuestions($);
  if (heading.length > 1 || (compact($("h1").text()) || null) !== edit.h1 ||
      result.length !== edit.faq.length || result.some((entry, i) =>
        entry.answer !== edit.faq[i]!.answer || entry.question !== edit.faq[i]!.question)) {
    throw new EditorialError("The rendered heading or questions do not match the reviewed copy.");
  }
}

export function prepareDocument(page: SitePage) {
  const $ = load(renderMarkdown(page.body), null, false);
  $("br").before(" ");
  prepareUsability($, page);
  if (page.editorial) renderEdits($, page.editorial);
  return $;
}
