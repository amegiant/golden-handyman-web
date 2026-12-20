import type { Inventory } from "./crawl.ts";

export function summarize({ pages, sitemapUrls }: Inventory) {
  const titles = new Map<string, string[]>();
  const missingH1: string[] = [];
  const invalidJsonLd: string[] = [];
  const seen = new Set<string>();
  for (const { content, finalUrl } of pages) {
    if (!content || !finalUrl || seen.has(finalUrl)) continue;
    seen.add(finalUrl);
    if (!content.headings.some(h => h.level === 1 && h.text)) missingH1.push(finalUrl);
    if (content.invalidJsonLd) invalidJsonLd.push(finalUrl);
    if (content.title) {
      const urls = titles.get(content.title) ?? [];
      urls.push(finalUrl);
      titles.set(content.title, urls);
    }
  }
  const duplicateTitles = [...titles].filter(([, urls]) => urls.length > 1);
  const broken = pages.filter(p => !p.content).map(page => ({
    url: page.url,
    status: page.finalStatus ?? page.status,
    sources: pages.filter(p => p.content?.internalLinks.includes(page.url)).map(p => p.url),
  }));
  const successful = pages.filter(p => p.status === 200 && p.content && sitemapUrls.includes(p.url));
  return { successful: successful.length, distinctHtml: seen.size, missingH1, duplicateTitles, broken, invalidJsonLd };
}

export function renderReport(data: Inventory) {
  const { successful, distinctHtml, missingH1, duplicateTitles, broken, invalidJsonLd } = summarize(data);
  const list = (items: string[]) => items.length ? items.map(item => "- " + item).join("\n") : "None.";
  const redirects = data.pages.filter(p => p.status >= 300 && p.status < 400);
  const title = (s: string) => s.replace(/\s+/g, " ").replace(/[\\`*_<>[\]]/g, "\\$&");
  return [
    "# Public page inventory",
    list(data.sitemaps),
    list([
      `Unique sitemap URLs: ${data.sitemapUrls.length}`,
      `Sitemap URLs serving HTML directly (HTTP 200): ${successful}`,
      `Total URLs checked, including internal links: ${data.pages.length}`,
      `Distinct HTML destinations: ${distinctHtml}`,
    ]),
    "## Missing or empty H1",
    list(missingH1),
    "## Duplicate titles",
    list(duplicateTitles.map(([text, urls]) => title(text) + " — " + urls.join(", "))),
    "## Broken links and unavailable pages",
    list(broken.map(b => `${b.status} ${b.url} (from ${b.sources.join(", ") || "sitemap"})`)),
    "## Redirects",
    list(redirects.map(p => `${p.status} ${p.url} → ${p.finalUrl ?? "stopped"}`)),
    "## Invalid JSON-LD",
    list(invalidJsonLd),
  ].join("\n\n") + "\n";
}
