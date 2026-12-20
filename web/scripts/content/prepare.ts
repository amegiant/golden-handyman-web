import { createHash } from "node:crypto";
import { load, type CheerioAPI } from "cheerio";
import { business } from "../../src/config/business.ts";
import { cleanMarkup } from "../../src/content/public-html.ts";
import type { PageContent } from "../inventory/parse.ts";
import { cityName, pageKind, publicGraph, questions, replaceContacts } from "./metadata.ts";
import { pageStyles, type StyleBank } from "./styles.ts";

type Asset = { src: string; webp: string; width: number; height: number; substituteAlt?: string; fallbackAlt?: string };
export type AssetIndex = Record<string, Asset>;
export type ImportContext = {
  assets: AssetIndex;
  styles: StyleBank;
  reviews: string[];
  remote: Map<string, { alt: string; pages: Set<string> }>;
};

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const origin = business.origin;
const safeAnchor = /^#[\w.-]+$/;
const simpleSlug = /^\/(?:[a-z0-9-]+\/)*$/;
function href(value: string, pageUrl: string) {
  if (value.startsWith("tel:")) return business.tel;
  if (value.startsWith("mailto:")) return "mailto:" + business.email;
  if (safeAnchor.test(value)) return value;
  const target = URL.parse(value, pageUrl);
  if (!target || target.protocol !== "https:" || target.username || target.password) return;
  if (/\/wp-admin|\/wp-login|\/author\/|gravatar|trustindex\.io|googleusercontent/i.test(target.href)) return;
  target.search = "";
  if (!safeAnchor.test(target.hash)) target.hash = "";
  return target.origin === origin ? target.pathname + target.hash : target.href;
}

export function mediaKey(src: string, url: string) {
  return src.startsWith("data:image/") ? "inline:" + createHash("sha256").update(src).digest("hex")
    : new URL(src, url).pathname;
}

function prepareImages($: CheerioAPI, ctx: ImportContext, path: string) {
  const images: { src: string; alt: string }[] = [];
  for (const link of $("a.e-gallery-item")) {
    const item = $(link);
    const alt = item.find("[aria-label]").attr("aria-label") || item.find("[data-alt]").attr("data-alt") || "";
    item.empty().append($("<img>").attr({ src: link.attribs.href ?? "", alt }));
  }
  for (const video of $("video")) {
    const poster = video.attribs.poster;
    if (poster && !$(video).siblings("img").length) $(video).replaceWith($("<img>").attr({ src: poster, alt: "" }));
    else $(video).remove();
  }
  for (const image of $("img")) {
    const el = $(image);
    const raw = image.attribs["data-lazy-src"] || image.attribs["data-src"] ||
      image.attribs["data-original"] || image.attribs.src;
    if (!raw) { el.remove(); continue; }
    const url = new URL(raw, origin + path);
    const alt = image.attribs.alt ?? "";
    if (!raw.startsWith("data:image/") && url.origin !== origin) {
      // Brand logos hosted by third parties require an approved local copy.
      // Include the existing brand label but never request an external file.
      if (url.protocol === "https:" && !/trustindex|googleusercontent|gravatar/.test(url.hostname)
        && !url.username && !url.password) {
        const ref = url.origin + url.pathname;
        const item = ctx.remote.get(ref) ?? { alt, pages: new Set<string>() };
        item.pages.add(path);
        ctx.remote.set(ref, item);
      }
      const label = alt || el.closest("a").attr("aria-label") || "";
      if (label) el.replaceWith($("<span>").addClass("brand-label").text(label));
      else el.remove();
      continue;
    }
    const key = mediaKey(raw, origin + path);
    const asset = ctx.assets[key];
    if (!asset) throw new Error("Unreviewed local image on " + path);
    const shownAlt = asset.substituteAlt ?? (alt || asset.fallbackAlt || "");
    const first = !images.length && !el.closest(".gh-hinge-brands, .tg-commercial").length;
    const picture = $("<picture>");
    if (asset.webp !== asset.src) picture.append($("<source>").attr({ type: "image/webp", srcset: asset.webp }));
    const img = $("<img>").attr({
      src: asset.src, alt: shownAlt, width: String(asset.width), height: String(asset.height),
      loading: first ? "eager" : "lazy", decoding: "async",
    });
    if (first) img.attr("fetchpriority", "high");
    if (image.attribs.class) img.addClass(image.attribs.class);
    if (asset.substituteAlt?.endsWith("illustration")) picture.addClass("illustration");
    picture.append(img);
    images.push({ src: asset.src, alt: shownAlt });
    el.replaceWith(picture);
  }
  return images;
}

function prepareForms($: CheerioAPI) {
  $(".ghsr-hp, input, textarea, .ghsr-status, .desk-motion-toggle, .desk-motion-status").remove();
  for (const form of $("form")) {
    const group = $(form);
    const hints = $("<details>").addClass("project-fields").append($("<summary>").text("Project information"));
    for (const child of group.find("option")) $(child).replaceWith($("<li>").text(norm($(child).text())));
    for (const child of group.find("select")) $(child).replaceWith($("<ul>").append($(child).contents()));
    for (const child of group.find("label, button")) $(child).replaceWith($("<span>").append($(child).contents()));
    hints.append(group.contents());
    group.replaceWith(hints);
    hints.before('<div class="slot-estimate"></div>');
  }
  for (const element of $("button,select")) {
    const el = $(element);
    if (el.attr("hidden") !== undefined || !norm(el.text())) el.remove();
    else el.replaceWith($("<span>").addClass("project-choice").text(norm(el.text())));
  }
}

function replaceReviews($: CheerioAPI, ctx: ImportContext) {
  for (const widget of $(".ti-widget")) {
    const texts = $(widget).find(".ti-review-text-container").toArray().map(node => norm($(node).text()));
    if (texts.length !== ctx.reviews.length || texts.some(text => !ctx.reviews.includes(text))) {
      throw new Error("Review text changed. Inspect it privately before importing.");
    }
    $(widget).replaceWith('<div class="slot-reviews"></div>');
  }
  $(".ti-hidden-markup, .ti-profile-img, .ti-name, .ti-profile-details, .ti-review-header, .ti-stars, .gh-centennial-review-cards").remove();
}

export function preparePage(pageUrl: string, source: string, meta: PageContent, ctx: ImportContext) {
  const path = new URL(pageUrl).pathname;
  if (!simpleSlug.test(path) || origin + path !== pageUrl) throw new Error("Unexpected page URL");
  const doc = load(source);
  if (doc("head > title").first().text().trim() !== meta.title) throw new Error("Mismatched capture " + path);
  const styles = pageStyles(doc, ctx.styles);
  const main = doc("main").first();
  if (!main.length) throw new Error("No main for " + path);
  // WordPress injects a second editorial section after the archive.
  if (path === "/blog/") main.append(doc(".gh-blog-guide").closest(".gh-site"));
  const $ = load(main.html()!, null, false);
  $("script, style, template, link, iframe, noscript, pre, object, embed, .screen-reader-text.skip-link").remove();
  $("main, #main").removeAttr("id");
  for (const el of $("main")) $(el).replaceWith($("<div>").append($(el).contents()));
  replaceReviews($, ctx);
  prepareForms($);
  const images = prepareImages($, ctx, path);
  for (const anchor of $("a")) {
    const el = $(anchor);
    const destination = href(el.attr("href") ?? "", pageUrl);
    if (destination) {
      el.attr("href", destination);
      if (destination.startsWith("https://")) el.attr("rel", "noopener noreferrer");
    } else el.replaceWith(el.contents());
  }
  for (const title of $("svg title")) $(title).remove();
  for (const node of $("[class]")) {
    const cls = (node.attribs.class ?? "").split(/\s+/).filter(s =>
      /^(?:gh-|ghsr-|slot-|desk-|tg-|entry-|tv-|elementor-|e-gallery-|post-|info-|project-|ekit-|contact-|screen-reader-|blog-|archive-|more-link|category-|entry$|navigation$|byline$|author$|published$|updated$|pagination$|align|brand-label$|illustration$)/.test(s)
      && !/elementor-element-[a-z0-9]{6,}|author-\d|^post-\d|^ghsr-hp/.test(s));
    if (cls.length) $(node).attr("class", cls.join(" "));
    else $(node).removeAttr("class");
  }
  for (const el of $("[id]")) {
    if (!/^[\w-]+$/.test(el.attribs.id!) || /^(?:elementor|post-|ti-|wp-)/.test(el.attribs.id!)) $(el).removeAttr("id");
  }
  const kind = pageKind(path);
  const heading = meta.headings.find(h => h.level === 1)?.text;
  const graph = publicGraph(meta.jsonLd);
  const crumbs = $(".gh-breadcrumb a").toArray().flatMap(a => {
    const target = $(a).attr("href");
    return target && simpleSlug.test(target) && target !== path ? [{ href: target, label: norm($(a).text()) }] : [];
  });
  if (!crumbs.length && path !== "/") crumbs.push({ href: "/", label: "Home" });
  const label = heading ?? meta.headings[0]?.text ?? meta.title;
  if (path !== "/") crumbs.push({ label, href: path });
  const faq = questions(graph);
  const front = {
    path, kind, title: meta.title, description: meta.description, canonical: meta.canonical, robots: meta.robots,
    openGraph: meta.openGraph, twitter: meta.twitter, h1: heading ?? null, heading: label, crumbs,
    city: cityName(path, kind),
    published: kind === "article" ? path.slice(1, 11).replaceAll("/", "-") : undefined,
    images, styles, faq, schema: graph,
  };
  if (path === "/about/") {
    for (const p of $("p")) {
      if (norm($(p).text()) === "Monday–Saturday, 9:00 am–6:00 pm Mountain Time. Sunday closed.") {
        $(p).text("{{business.open}} · {{business.closed}}");
      }
    }
  }
  const markup = cleanMarkup($.html())
    .replace(/\s+/g, " ").trim()
    .replace(/(<\/(?:section|p|article|h[1-4]|details|aside|ul|ol|figure)>)(?=<)/g, "$1\n")
    .replace(/ *\n */g, "\n");
  const markdown = replaceContacts("---\n" + JSON.stringify(front, null, 2) + "\n---\n\n" + markup + "\n");
  if (/ti-review-|wpnonce|wordpress_logged_in|wp-admin|\/author\/|gravatar|(?:[\w.+-]+)@[\w.-]+\.[a-z]{2,}|data:image|<script|\bonclick=/i.test(markdown)) {
    throw new Error("Unapproved markup or contact on " + path);
  }
  return markdown;
}
