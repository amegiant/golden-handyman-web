import { load } from "cheerio";

export type Assets = { entry: string; mobile: Record<string, string> };

export function publicDocument(html: string, assets: Assets) {
  // All input is our own complete, server-rendered Next document. Preserve
  // metadata and JSON-LD. No client routing or Flight replay is needed here.
  if (!/^\/enhance\/public-[\w-]+\.js$/.test(assets.entry)) throw new Error("Invalid browser asset");
  const $ = load(html);
  if (!$("main#main").length || $("template[data-dgst]").length || !$("[data-search-root]").length) {
    throw new Error("Expected completely rendered public HTML");
  }
  $("script").not('[type="application/ld+json"]').remove();
  $('link[as="script"], link[rel="modulepreload"]').remove();
  $("picture source[srcset]").each((_, node) => {
    const el = $(node);
    const mobile = assets.mobile[el.attr("srcset")!];
    if (mobile) el.before($("<source>").attr({ type: "image/webp", media: "(max-width: 600px)", srcset: mobile }));
  });
  $("head").append($("<script>").attr({ src: assets.entry, type: "module" }));
  return $.html();
}

export function publicPath(url: string, paths: ReadonlySet<string>) {
  if (!url.startsWith("/") || url.startsWith("//") || url.includes("\\")) return;
  const { pathname, searchParams } = new URL(url, "http://localhost");
  if (!paths.has(pathname)) return;
  if (pathname === "/" && ["p", "page_id", "cat", "s", "feed", "paged"].some(key => searchParams.has(key))) return;
  return pathname;
}
