import { load, type CheerioAPI, type Cheerio } from "cheerio";
import type { Element, AnyNode } from "domhandler";
import { Text } from "domhandler";
import { business } from "../config/business.ts";
import { renderMarkdown } from "./public-html.ts";
import type { SitePage } from "./types";
import { prepareUsability } from "./usability.ts";
import { placeIcons } from "./icons.ts";
import { compact, questionFields, visibleQuestions } from "./questions.ts";
import { EditorialError } from "./revisions.ts";
import { applyEdits } from "./page-edits.ts";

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
  if (["blog", "category", "article"].includes(page.kind)) {
    $(".entry-meta .author").before(" ");
    $(".entry-meta time.published + time.updated").each((_, element) => {
      const updated = $(element);
      if (compact(updated.prev().text()) === compact(updated.text())) updated.remove();
      else updated.before(" · Updated ");
    });
    $(".post-navigation").removeClass("navigation");
    $("ul:has(> .entry-list-item)").addClass("article-cards");
  }
  if (page.kind === "city") {
    const site = $(".gh-site").first();
    const view = site.children(".gh-view").first();
    const first = (view.length ? view : site).children().first();
    const actions = first.find(".gh-actions").first().addClass("city-actions");
    const call = actions.find('a.gh-call[href^="tel:"]').first();
    if (call.length) {
      const label = compact(call.text());
      call.attr("aria-label", label).text("Call").append($("<span>").text(label.replace(/^Call/, "")));
      actions.prepend(call);
    }
    // The buttons follow the opening line, so a small phone shows them at once.
    // The next paragraph stays, below the buttons and the ratings.
    const opening = first.find(".gh-lead, .gh-service-promise").first();
    actions.next(".slot-trust").after(opening.nextUntil(".gh-actions").filter("p"));
    const form = $(".gh-service-request:has(.slot-estimate)").first();
    if (first.length && form.length && !first.find(form).length) first.after(form);
    $(".gh-denver-request-slot:empty").remove();
  }
  $(".gh-service-request > p").each((_, el) => {
    $(el).contents().each((_, text) => {
      if (text.type === "text") text.data = text.data.replace(
        /A few quick details help us review your request\.(?: Choose “Not sure” wherever you need help\.)?/,
        "Tell us what needs to be done, one job or a whole list. Photos help a lot.");
    });
  });
  // The Elementor gallery shipped with a level-two title and no h1.
  // Change only the visible heading level. Keep the legacy anchor and copy.
  if (!($("h1").length) && page.kind === "gallery") {
    const title = $(".gh-gallery-intro h2").first().get(0);
    if (title) title.name = "h1";
  }
  if (page.kind === "section" && !questionFields($).length) {
    const group = $("<section>").append($("<h2>").text("Frequently asked questions"));
    for (const [question, answer] of [
      ["What should I include in my request?", "Include your ZIP code and describe the work in Project details. You can attach up to five photos."],
      ["Can I request several jobs together?", "Yes. List each item and its location so we can review the work and access together."],
      ["Does a request book a visit?", "We review your request first and agree on the work, price and timing with you before the visit."],
    ] as const) {
      group.append($("<h3>").text(question), $("<p>").text(answer));
    }
    $.root().append(group);
  }
  if (["mailbox-installation", "cabinet-hinge-adjustment", "fence-repair"].includes(page.path.split("/").at(-2)!)) {
    const [general, specific] = questionFields($).filter(q => /^How much .*cost\?$/i.test(q.question) ||
      /^How much .*cost in Denver\?$/i.test(q.question));
    if (general && specific && general.prompt.closest(".gh-added-faq").length) {
      general.paragraph.remove();
      general.prompt.remove();
    }
  }
  // Makers' instructions and reviews open beside this site. The visitor keeps the page and the form.
  $('a[href^="https://"]').each((_, el) => {
    if (!el.attribs.href!.startsWith(business.origin + "/")) {
      const qualified = (el.attribs.rel ?? "").split(/\s+/).filter(value => ["nofollow", "sponsored", "ugc"].includes(value));
      $(el).attr({ target: "_blank", rel: ["noopener", "noreferrer", ...new Set(qualified)].join(" ") });
    }
  });
  if (page.edits) applyEdits($, page.edits);
  if (page.editorial) renderEdits($, page.editorial);
  placeIcons($, page);
  return $;
}
