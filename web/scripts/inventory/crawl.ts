import { parsePage, parseSitemap, type PageContent } from "./parse.ts";
import { createReader, site } from "./request.ts";
import { internalUrl } from "./urls.ts";

export type Page = {
  url: string;
  status: number;
  finalUrl: string | null;
  finalStatus: number | null;
  content: PageContent | null;
};

export async function crawl(origin = site, read = createReader(origin)) {
  const maps = new Set([origin + "/sitemap_index.xml"]);
  const sitemapUrls = new Set<string>();
  for (const map of maps) {
    if (maps.size > 50) throw new Error("Too many sitemaps");
    const { body, finalUrl, finalStatus } = await read(map);
    if (!finalUrl || finalStatus !== 200) throw new Error(`Sitemap unavailable: ${map} (${finalStatus})`);
    const { kind, locations } = parseSitemap(body);
    for (const location of locations) {
      const target = internalUrl(location, finalUrl, origin);
      if (!target) throw new Error(`Unexpected URL in ${map}`);
      if (kind === "index") maps.add(target);
      else sitemapUrls.add(target);
    }
  }

  const pending = new Set([...sitemapUrls].sort());
  const pages: Page[] = [];
  for (const url of pending) {
    if (pending.size > 2000) throw new Error("Unexpected number of internal URLs");
    const { status, finalUrl, finalStatus, type, body } = await read(url);
    const isHtml = type === "text/html" || type === "application/xhtml+xml";
    const content = finalUrl && finalStatus === 200 && isHtml ? parsePage(body, finalUrl) : null;
    pages.push({ url, status, finalUrl, finalStatus, content });
    for (const link of content?.internalLinks ?? []) pending.add(link);
  }
  return { sitemaps: [...maps].sort(), sitemapUrls: [...sitemapUrls].sort(), pages };
}

export type Inventory = Awaited<ReturnType<typeof crawl>>;
