import type { CheerioAPI } from "cheerio";
import type { AnyNode, Element } from "domhandler";
import { Text } from "domhandler";
import paths from "../../content/paths.json" with { type: "json" };
import groups from "../config/service-menu.json" with { type: "json" };
import { compact, questionFields } from "./questions.ts";
import type { PageLink, SitePage } from "./types";
import { cities } from "./service-areas.ts";

const serviceLinks = new Map(groups.flatMap(group => group.links.slice(1)).filter(item =>
  item.href !== "/handyman-denver/").map(item => [item.href, item]));

const slug = (path: string) => path.split("/").at(-2)!;
const jobPaths = new Map([...serviceLinks.keys()].map(href => [slug(href), href]));

// Retailer pages belong to a navigation group of brands. Suggest actual
// jobs for that product type before falling back to the rest of the menu.
function assemblyJobs(name: string) {
  if (/^(?:dicks-sporting-goods|academy-sports)-/.test(name)) {
    return ["gym-equipment-assembly", "basketball-hoop-assembly", "trampoline-assembly", "game-table-assembly"];
  }
  if (/^(?:weber-|sunjoy-|lowes-|sams-club-|costco-)/.test(name)) {
    return ["grill-assembly", "gazebo-pergola-assembly", "prefabricated-shed-assembly", "furniture-assembly"];
  }
  if (/^closetmaid-/.test(name)) return ["closet-installation", "wardrobe-assembly", "ikea-pax-assembly"];
  if (/^(?:office-depot-|bush-|sauder-)/.test(name)) {
    return ["desk-assembly", "furniture-assembly", "shelf-installation", "furniture-anti-tip-anchoring"];
  }
  if (name.endsWith("-furniture-assembly") && name !== "baby-furniture-assembly") {
    return ["furniture-assembly", "bed-frame-assembly", "desk-assembly", "dresser-assembly"];
  }
  return [];
}

export const cityLinks = cities.map(label => {
  const name = label.toLowerCase().replaceAll(" ", "-");
  const href = ["centennial", "greenwood-village"].includes(name)
    ? "/services/service-areas/" + name + "/" : "/handyman-" + name + "/";
  return { label, href };
});

// Only published local jobs get a link. Legacy redirect paths never enter the inventory.
const localJobs = paths.flatMap(href => {
  if (!/^\/services\/service-areas\/[^/]+\/[^/]+\/$/.test(href)) return [];
  const city = cityLinks.find(link => href.startsWith(link.href));
  const metro = serviceLinks.get(jobPaths.get(slug(href)) ?? "");
  if (!metro || !city) throw new Error("Missing service or city for " + href);
  return [{ metro, local: { href, label: metro.label + " in " + city.label } }];
});

export function locationGuides(path: string): PageLink[] {
  return localJobs.flatMap(({ metro, local }) => {
    if (path === metro.href) return [local];
    if (path === local.href) return [{ href: metro.href, label: metro.label + " across metro Denver" }];
    return [];
  });
}

function relatedServices($: CheerioAPI, page: SitePage) {
  const section = groups.find(group => group.links[0]?.href === page.path);
  const direct = jobPaths.get(slug(page.path));
  const category = section ?? groups.find(group => group.links.some(link => link.href === direct));
  const references = (selector: string) => $(selector).toArray().map(el => $(el).attr("href") ?? "");
  const links = new Map<string, PageLink>();
  for (const href of [
    ...assemblyJobs(slug(page.path)).map(job => jobPaths.get(job) ?? ""),
    ...references(".gh-service-aside a, .gh-service-options a"),
    ...references(".gh-service-content a, .gh-prose a"),
    ...(category?.links.slice(1).map(item => item.href) ?? []),
  ]) {
    const item = serviceLinks.get(href);
    if (item && item.href !== page.path && slug(item.href) !== slug(page.path)) links.set(item.href, item);
    if (links.size === 4) break;
  }
  return [...links.values()];
}

// A long sentence with several links may still span six lines on a phone.
// Count the links, but only split plain text. Prefer punctuation near the
// middle, then a conjunction. The original whitespace stays in the HTML.
function mobileClause($: CheerioAPI, nodes: AnyNode[]) {
  const copy = nodes.map(node => node.type === "text" ? node.data : $(node).text());
  const length = copy.join("").length;
  if (length < 140) return nodes;
  let start = 0;
  let score = Infinity;
  let cut: { node: number; offset: number } | undefined;
  for (const [i, text] of copy.entries()) {
    if (nodes[i]?.type === "text") {
      for (const match of text.matchAll(/(?<=[,:])\s+|\s+(?=(?:and|or|but|so|with|for|whether|before|including|using|can|when|if)\b)/gi)) {
        const offset = start + match.index;
        if (offset < 42 || length - offset < 42) continue;
        const weight = Math.abs(length / 2 - offset) + (/[,:]/.test(text[match.index - 1] ?? "") ? 0 : 28);
        if (weight < score) {
          score = weight;
          cut = { node: i, offset: match.index };
        }
      }
    }
    start += text.length;
  }
  if (!cut) return nodes;
  const text = copy[cut.node]!;
  const br = $('<br class="sentence-break clause-break">').get(0)!;
  return [...nodes.slice(0, cut.node), new Text(text.slice(0, cut.offset)), br,
    new Text(text.slice(cut.offset)), ...nodes.slice(cut.node + 1)];
}

// Keep paragraphs readable without breaking decimal amounts or changing
// the text returned by the FAQ editor.
function splitLongCopy($: CheerioAPI) {
  $("p, li").each((_, element) => {
    const line = $(element);
    if (line.find("p, li, img, svg").length || compact(line.text()).length < 110) return;
    const content: AnyNode[] = [];
    let sentence: AnyNode[] = [];
    for (const node of line.contents().toArray()) {
      if (node.type === "tag" && node.name === "br") {
        content.push(...mobileClause($, sentence), node);
        sentence = [];
        continue;
      }
      if (node.type !== "text") {
        sentence.push(node);
        continue;
      }
      const parts = node.data.split(/(?<=[.!?;])(?=\s)/u);
      sentence.push(new Text(parts.shift()!));
      for (const part of parts) {
        content.push(...mobileClause($, sentence), $('<br class="sentence-break">').get(0)!);
        sentence = [new Text(part)];
      }
    }
    line.empty().append([...content, ...mobileClause($, sentence)]);
  });
}

const galleries = [
  ".gh-project-carousel", ".gh-approved-work-gallery", ".gh-toilet-project-pair", ".gh-work-photos",
  "#gh-christmas-projects", ".gh-blind-work-photos", ".desk-work-gallery", ".gh-curtain-work-gallery",
].join(",");

function heading($: CheerioAPI, node?: Element) {
  if (!node) return;
  const el = $(node);
  const title = { text: compact(el.text()), id: el.attr("id") };
  el.remove();
  return title;
}

// Extract the approved copy once, after editorial changes. Only sanitized
// fragments are used as HTML. Semantic headings and deep links survive the
// removal of theme columns, duplicate calls to action and inert controls.
export function serviceLayout($: CheerioAPI, page: SitePage) {
  const links = relatedServices($, page);
  // Promote only an explicitly marked, plain-text planning tip. Leave rich
  // content, edited markup and any additional anchor targets in the notes.
  let tip: { id: string; title: string; text: string } | undefined;
  if (page.kind === "city-service") {
    const title = $("h2.local-project-tip[id]").first();
    const paragraph = title.next("p:not([id])");
    const id = title.attr("id");
    if (id && paragraph.length && !title.children().length && !paragraph.children().length) {
      tip = { id, title: compact(title.text()), text: compact(paragraph.text()) };
      title.remove();
      paragraph.remove();
    }
  }
  // The steps of this job stand in the open, under the general three.
  let job: { id?: string; title: string; steps: string[] } | undefined;
  const block = $(".gh-job-steps").first();
  if (block.length) {
    const title = block.find("h2").first();
    job = {
      id: title.attr("id"), title: compact(title.text()),
      steps: block.find("li").toArray().map(item => compact($(item).text())),
    };
    block.remove();
  }
  splitLongCopy($);
  const questions = questionFields($).map(({ prompt, paragraph, question }) => {
    const row = { question, id: prompt.attr("id"), html: paragraph.html() ?? "" };
    prompt.remove();
    paragraph.remove();
    return row;
  });
  const h1 = compact($("h1").text());
  const review = heading($, $("#gh-google-reviews h2").get(0));
  const form = heading($, $(".gh-service-request h2").get(0));
  const gallery = $(galleries).first();
  const photo = heading($, gallery.find("h2").get(0));
  const photoAnchor = gallery.attr("id");
  const faqHeadings = $("h2").filter((_, el) => /\b(?:faq|faqs|questions?)\b/i.test(compact($(el).text())));
  const faq = heading($, faqHeadings.get(0));
  faqHeadings.slice(1).remove();

  // Turn the two repeating theme prompts into useful destinations at the
  // end of the detailed copy. Retain service-specific instructions and IDs.
  const actions = $('<div class="note-actions"></div>');
  for (const [section, selector] of [
    [".gh-bottom-cta > .gh-shell", "a.gh-request"],
    [".gh-service-aside > div", "a.gh-call"],
  ] as const) {
    const block = $(section).filter(":has(> h2):has(.gh-actions)").first();
    const link = block.find(selector).first();
    if (!block.length || !link.attr("href")) continue;
    block.children("p").filter((_, el) => compact($(el).text()) === "We’ll discuss the work and pricing with you.").remove();
    const hasInlineAction = block.find(selector === "a.gh-call"
      ? 'p a[href^="tel:"]'
      : 'p a[href="#request-estimate"], p a[href^="/contact/"]').length;
    if (!hasInlineAction) block.append(link.removeClass("gh-btn gh-request gh-call"));
    block.find(".gh-actions, .gh-eyebrow").remove();
    actions.append(block);
  }
  $("h1, .gh-breadcrumb, .gh-page-contents, .gh-service-subject-icon, .gh-actions, .gh-eyebrow").remove();
  $(".slot-trust, .slot-estimate, .slot-booking-link, .slot-reviews, .gh-service-request, #gh-google-reviews").remove();
  $(".gh-hero-trust, .gh-carousel-controls, .gh-carousel-note, .gh-photo-option, .gh-also-serving").remove();
  $(".gh-service-aside > div").filter((_, el) => !$(el).find("p, h2, h3, ul").length).remove();
  $(".gh-service-intro > a.gh-text-link, .gh-tv-hero-copy > a.gh-text-link").remove();
  $(galleries).remove();
  // Project photos now live in the portfolio. Keep useful text links from captions.
  $("figure").each((_, el) => {
    const fig = $(el);
    for (const link of fig.find("figcaption a").toArray()) fig.before($("<p>").append($(link)));
    fig.remove();
  });
  $('a[href^="/media/"], a[href^="/wp-content/uploads/"]').remove();
  $(".gh-service-aside, aside").each((_, element) => { element.name = "div"; });
  $(".gh-service-aside").last().appendTo($.root());
  if (actions.children().length) $.root().append(actions);
  // The supplemental copy uses a single column. Keep only the logo treatments
  // from the old CSS, never fixed widths or nested service hero layouts.
  $("[class]").each((_, element) => {
    const el = $(element);
    const classes = el.attr("class")!.split(/\s+/).filter(name =>
      /(?:brand|logo|sentence-break|clause-break|service-options|service-coverage|note-actions)/.test(name));
    if (classes.length) el.attr("class", classes.join(" "));
    else el.removeAttr("class");
  });
  $("img").attr("loading", "lazy").removeAttr("fetchpriority");
  $("a:has(img), a:has(svg)").addClass("product-mark");
  $(".product-mark").parent().each((_, node) => {
    const parent = $(node);
    (parent.is("li") ? parent.parent() : parent).addClass("product-marks");
  });
  for (const el of $("p,span,li,ul,section,nav,div,a").get().reverse()) {
    const node = $(el);
    if (!node.attr("id") && !compact(node.text()) && !node.find("img,svg,[id]").length) node.remove();
  }
  return { h1, links, review, form, photo, photoAnchor, faq, questions, tip, job, notes: $.root().html() ?? "" };
}
