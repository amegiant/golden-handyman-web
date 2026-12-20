import { createHash } from "node:crypto";
import type { CheerioAPI } from "cheerio";
import postcss from "postcss";

// Keep the public content layout, excluding header, footer, form and plugin
// rules. Do not copy fonts, tracking pixels, external URLs or inline styles.
function scopedStyles(css: string) {
  const root = postcss.parse(css);
  root.walkComments(comment => { comment.remove(); });
  root.walkAtRules(rule => {
    if (!["media", "supports"].includes(rule.name) || /[<@\\]|url\(/i.test(rule.params)) rule.remove();
  });
  root.walkRules(rule => {
    const selectors = rule.selectors.filter(selector =>
      /\.(?:gh-|tg-commercial|desk-|tv-|disposal-)|\[data-page/.test(selector)
      && !/\.gh-(?:header|navigation|site-header|footer|nav\b|menu|search|site-search|site-footer)|:root|[<>]\/|@|\\/.test(selector)
    );
    if (!selectors.length) rule.remove();
    else rule.selectors = selectors.map(s => ":where(.migrated) " + s.trim());
  });
  root.walkDecls(decl => {
    const value = decl.value;
    if (/(?:url|image-set|expression|attr)\s*\(|[<>@\\]|javascript:|https?:|\/\*/i.test(value)
      || /^(?:behavior|filter-src|-moz-binding)$/.test(decl.prop)
      || (decl.prop === "position" && value === "fixed")) decl.remove();
  });
  root.walkRules(rule => { if (!rule.nodes.length) rule.remove(); });
  root.walkAtRules(rule => { if (!rule.nodes?.length) rule.remove(); });
  const result = root.toString().replace(/\s+/g, " ").trim().replace(/} */g, "}\n").trim();
  if (/<\/style|@import|url\s*\(|javascript:|data:|\b(?:nonce|secret)\b|https?:\/\//i.test(result)) {
    throw new Error("Non-local style");
  }
  return result;
}

export type StyleBank = Map<string, string>;

export function pageStyles($: CheerioAPI, bank: StyleBank) {
  const ids = new Set<string>();
  for (const el of $("style")) {
    const raw = $(el).text();
    if (el.attribs.id === "gh-site-search-style") continue;
    if (!$(el).closest("main").length && !raw.includes(".gh-site{--ink:") &&
      !["gh-site-seo-navigation-css", "gh-breadcrumb-font"].includes(el.attribs.id ?? "")) continue;
    if (!raw.trim()) continue;
    const id = createHash("sha256").update(raw).digest("hex").slice(0, 16);
    if (!bank.has(id)) bank.set(id, scopedStyles(raw));
    if (bank.get(id)) ids.add(id);
  }
  return Array.from(ids);
}
