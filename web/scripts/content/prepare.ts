import { createHash } from "node:crypto";
import { load, type CheerioAPI } from "cheerio";
import { business } from "../../src/config/business.ts";
import { cleanMarkup } from "../../src/content/public-html.ts";
import type { PageContent } from "../inventory/parse.ts";
import { applyPricingRule } from "../pricing-change.ts";
import { hasTimeRate } from "../../src/lib/price-policy.ts";
import { cityName, pageKind, publicGraph, questions, replaceContacts } from "./metadata.ts";
import { pageStyles, type StyleBank } from "./styles.ts";

type Asset = { src: string; webp: string; width: number; height: number; substituteAlt?: string; fallbackAlt?: string };
export type AssetIndex = Record<string, Asset>;
export type ImportContext = {
  assets: AssetIndex;
  styles: StyleBank;
  reviews: { text: string; rating: number }[];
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

// These photos were only declared in Elementor's page-specific stylesheets.
// Import the reviewed files through the regular picture pipeline. Never copy
// arbitrary CSS URLs or restore the hidden alternate About banner.
function prepareBackgrounds($: CheerioAPI, path: string) {
  function photo(file: string, alt = "") {
    return $("<img>").attr({ src: "/wp-content/uploads/2024/12/" + file, alt });
  }
  if (path === "/about/") {
    const portrait = $(".elementor-element-7715cde");
    portrait.parent().addClass("gh-about-intro");
    portrait.addClass("gh-about-portrait").prepend(
      photo("DC2E50C9-0F3E-4958-A08D-2E69614840C3.png", "Tim Golden Hands team member in uniform"),
    );
    $(".elementor-element-ca80ed0").addClass("gh-about-benefits").prepend(
      photo("8C162194-B8FF-4CCD-87AB-2D9664DB6166-scaled.jpeg"),
    );
  } else if (path === "/gallery/") {
    $(".elementor-element-dccbee3").addClass("gh-gallery-intro").prepend(
      photo("5C8DC75F-B053-4DF9-A93F-9E4BB48830C1.png"),
    );
  }
}

function prepareImages($: CheerioAPI, ctx: ImportContext, path: string) {
  prepareBackgrounds($, path);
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
    const remote = !raw.startsWith("data:image/") && url.origin !== origin;
    const eligible = remote && url.protocol === "https:" && !url.username && !url.password
      && !/trustindex|googleusercontent|gravatar/.test(url.hostname);
    // A reviewed brand can be served only through the local manifest. Never
    // persist query strings, copy a profile image or fetch a URL at runtime.
    const ref = url.origin + url.pathname;
    const asset = remote ? (eligible && ctx.assets[ref]) : ctx.assets[mediaKey(raw, origin + path)];
    if (remote && !asset) {
      if (eligible) {
        const item = ctx.remote.get(ref) ?? { alt, pages: new Set<string>() };
        item.pages.add(path);
        ctx.remote.set(ref, item);
      }
      const label = alt || el.closest("a").attr("aria-label") || "";
      if (label) el.replaceWith($("<span>").addClass("brand-label").text(label));
      else el.remove();
      continue;
    }
    if (!asset) throw new Error("Unreviewed local image on " + path);
    if (remote && (!/^\/media\/brand-\d{3}\.png$/.test(asset.src) ||
        asset.webp !== asset.src.replace(/\.png$/, ".webp"))) throw new Error("Invalid brand asset on " + path);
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
    // Preserve the two reviewed contrast treatments without accepting inline CSS.
    if (remote && image.attribs.style === "filter:brightness(0)") img.addClass("gh-brand-ink");
    if (remote && el.parent().attr("style") === "background:#26372e;border-radius:4px")
      el.parent().addClass("gh-brand-backdrop");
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
    const remaining = new Map(ctx.reviews.map(review => [review.text, review.rating]));
    for (const node of $(widget).find(".ti-review-text-container")) {
      const text = norm($(node).text());
      if (!remaining.has(text)) throw new Error("Review text changed. Inspect it privately before importing.");
      const stars = $(node).siblings(".ti-stars").find(".ti-star");
      const full = stars.filter((_, star) =>
        $(star).attr("src") === "https://cdn.trustindex.io/assets/platform/Google/star/f.svg").length;
      // A different provider asset or rating needs a fresh visual review.
      if (stars.length !== 5 || full !== 5 || remaining.get(text) !== full) {
        throw new Error("Review rating changed. Inspect it privately before importing.");
      }
      remaining.delete(text);
    }
    if (remaining.size) throw new Error("Review text changed. Inspect it privately before importing.");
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
  if (path === "/") $(".tg-commercial__note").remove();
  replaceReviews($, ctx);
  const graph = publicGraph(applyPricingRule($, path, meta.jsonLd));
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
    // Keep the two owner-approved experience statements on reimport.
    // Other seven-year periods (such as record retention) are unrelated.
    $("p").contents().each((_, child) => {
      if (child.type !== "text") return;
      child.data = child.data.replace("With over seven years of experience, we prioritize",
        "With 10 years of experience, we prioritize")
        .replace("With 7 years of experience and over 3,500 satisfied clients",
          "With 10 years of experience and over 3,500 satisfied clients");
    });
    for (const p of $("p")) {
      if (norm($(p).text()) === "Monday–Saturday, 9:00 am–6:00 pm Mountain Time. Sunday closed.") {
        $(p).text("{{business.open}} · {{business.closed}}");
      }
    }
  }
  // Change only the owner's workmanship terms. Leave manufacturer warranties,
  // the privacy response period and other unrelated deadlines intact.
  $("p, strong, h2").contents().each((_, child) => {
    if (child.type !== "text") return;
    child.data = child.data.replace("We provide a 30-day workmanship guarantee: we correct defects",
      "We guarantee our workmanship for {{business.warrantyterm}}. We correct defects");
    if (path === "/about/") {
      child.data = child.data.replace("a 30-day quality guarantee", "a quality guarantee of {{business.warrantymax}}")
        .replace("a 30-day guarantee on all services", "a workmanship guarantee of {{business.warrantyterm}}");
    }
    if (path === "/tv-mounting-in-the-denver-area/") {
      child.data = child.data.replace("30-day workmanship guarantee", "Workmanship guarantee of {{business.warrantymax}}");
    }
  });
  const markup = cleanMarkup($.html())
    .replace(/\s+/g, " ").trim()
    .replace(/(<\/(?:section|p|article|h[1-4]|details|aside|ul|ol|figure)>)(?=<)/g, "$1\n")
    .replace(/ *\n */g, "\n");
  const markdown = replaceContacts("---\n" + JSON.stringify(front, null, 2) + "\n---\n\n" + markup + "\n");
  if (hasTimeRate([front, $.text()])) throw new Error("Review the public pricing on " + path);
  if (/ti-review-|wpnonce|wordpress_logged_in|wp-admin|\/author\/|gravatar|(?:[\w.+-]+)@[\w.-]+\.[a-z]{2,}|data:image|<script|\bonclick=/i.test(markdown)) {
    throw new Error("Unapproved markup or contact on " + path);
  }
  return markdown;
}
