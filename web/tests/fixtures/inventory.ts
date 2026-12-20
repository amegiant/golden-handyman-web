const service = "/services/sample/";
const numbered = (group: string, count: number) =>
  Array.from({ length: count }, (_, i) => `/${group}/${i + 1}/`);

const maps = new Map([
  ["/page-sitemap.xml", ["/", service, ...numbered("page", 165)]],
  ["/post-sitemap.xml", numbered("post", 10)],
  ["/category-sitemap.xml", numbered("category", 4)],
]);
const pages = new Set(Array.from(maps.values()).flat());

function sitemap(paths: string[], index = false) {
  const root = index ? "sitemapindex" : "urlset";
  const tag = index ? "sitemap" : "url";
  const entries = paths.map(path => `<${tag}><loc>${path}</loc></${tag}>`).join("");
  return `<?xml version="1.0" encoding="UTF-8"?>
    <${root} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</${root}>`;
}

function documentHtml(path: string) {
  const home = path === "/";
  const label = home ? "Home page" : path === service ? "Service page" : `Document ${path}`;
  const title = home || path === service ? "Shared sample title" : label;
  return `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${label} for offline inventory testing.">
  <meta name="robots" content="noindex, nofollow">
  <link rel="canonical" href="${path}">
  <meta property="og:title" content="${title}">
  <meta name="twitter:title" content="${title}">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"${label}"}</script>
  <style>
    body { margin: 0; background: #eef3f6; color: #183552; font: 17px/1.5 system-ui, sans-serif }
    main { max-width: 44rem; margin: 8vh auto; padding: clamp(24px, 5vw, 64px); background: white;
           border-top: 6px solid #05746a; border-radius: 12px }
    small { font-weight: 700; text-transform: uppercase; letter-spacing: .1em; color: #05746a }
    h1 { font-size: clamp(36px, 6vw, 64px); line-height: 1.1; margin: .5em 0 .3em }
    code { background: #eef3f6; padding: 4px 8px; border-radius: 5px }
    h2 { font-size: 20px; border-top: 1px solid #ccd9de; margin-top: 32px; padding-top: 20px }
    nav { display: flex; flex-wrap: wrap; gap: 10px }
    a { color: #075d65; padding: 10px 14px; background: #e6f6f2; border-radius: 6px }
  </style>
</head><body><main>
  <small>Synthetic test fixture</small>
  ${path === "/extra/" ? "" : `<h1>${label}</h1>`}
  <code>${path}</code>
  <h2>Inventory check</h2>
  <p>${home || path === service
    ? "The home and service samples share a title to test duplicate detection."
    : "This document tests internal page discovery."}</p>
  <nav aria-label="Test links">${home
    ? `<a href="${service}">Service</a><a href="/extra/">Unlisted page</a>
       <a href="/old/">Redirect</a><a href="/missing/">Broken link</a>`
    : '<a href="/">Home</a>'}</nav>
</main></body></html>`;
}

export function fixture(path: string): { status: number; body: string; location?: string } {
  if (path === "/sitemap_index.xml") return { status: 200, body: sitemap([...maps.keys()], true) };
  const paths = maps.get(path);
  if (paths) return { status: 200, body: sitemap(paths) };
  if (path === "/old/") return { status: 301, body: "", location: service };
  if (path === "/extra/" || pages.has(path)) return { status: 200, body: documentHtml(path) };
  return { status: 404, body: "<h1>Missing test document</h1>" };
}
