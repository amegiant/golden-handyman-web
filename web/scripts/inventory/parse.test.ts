import { describe, expect, it } from "vitest";
import { parsePage, parseSitemap } from "./parse.ts";

const origin = "https://example.test";

describe("parseSitemap", () => {
  it("reads prefixed indexes and decodes XML entities and CDATA", () => {
    expect(parseSitemap(`<?xml version="1.0"?>
      <s:sitemapindex xmlns:s="http://www.sitemaps.org/schemas/sitemap/0.9">
        <s:sitemap><s:loc> pages.xml?a=1&amp;b=2 </s:loc></s:sitemap>
        <s:sitemap><s:loc><![CDATA[posts.xml]]></s:loc></s:sitemap>
      </s:sitemapindex>`)).toEqual({
      kind: "index",
      locations: ["pages.xml?a=1&b=2", "posts.xml"],
    });
  });

  it("accepts only direct, correctly namespaced page locations", () => {
    expect(parseSitemap(`
      <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
              xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
        <url>
          <loc>/first/</loc>
          <image:image><image:loc>/nested.jpg</image:loc></image:image>
          <image:loc>/direct.jpg</image:loc>
          <extension><loc>/not-a-page/</loc></extension>
        </url>
        <url><loc>/second/</loc></url>
      </urlset>`)).toEqual({ kind: "urls", locations: ["/first/", "/second/"] });
  });

  it.each([
    "<html><body>Maintenance</body></html>",
    '<urlset xmlns="urn:other"><url><loc>/</loc></url></urlset>',
    "<urlset><url><loc> </loc></url></urlset>",
    "<urlset><url><loc>/a</loc><loc>/b</loc></url></urlset>",
  ])("rejects an invalid sitemap %s", (xml) => {
    expect(() => parseSitemap(xml)).toThrow();
  });
});

describe("parsePage", () => {
  it("separates multiline headings and retains answers in collapsed panels", () => {
    const page = parsePage(`<main>
      <h1>Example<br><em>heading</em></h1><a>First</a><a>Second</a>
      <h2><button aria-controls="panel" aria-expanded="false">Question?</button></h2>
      <div id="panel" hidden aria-hidden="true">Answer.</div>
      <div hidden>Unrelated markup</div>
    </main>`, origin);
    expect(page.headings[0]?.text).toBe("Example heading");
    expect(page.mainText).toBe("Example heading First Second Question? Answer.");
  });

  it("keeps metadata, ordered headings, and main text separate from site navigation", () => {
    const page = parsePage(`
      <head>
        <title>Page &amp; title</title>
        <meta NAME="Description" content="Sample description">
        <link rel="Canonical" href="../page/">
        <meta name="robots" content="index,follow">
        <meta property="og:image" content="https://cdn.example.test/a.jpg?size=small">
        <meta property="og:image" content="https://cdn.example.test/b.jpg">
        <meta name="twitter:card" content="summary">
      </head>
      <body>
        <header><a href="/menu/">Menu</a></header>
        <main>
          <h1>Sample   <em>page</em></h1>
          <nav>Skip</nav>
          <h2>First</h2><p>Read <b>this</b>.<br>Next.</p>
          <script>ignore()</script><style>.hidden { display: none }</style>
          <h3>Subheading</h3><h2>Second</h2>
          <details><summary>More</summary>Still here.</details>
        </main>
        <footer>Footer</footer>
      </body>`, origin + "/section/old/");
    expect(page).toMatchObject({
      title: "Page & title",
      description: "Sample description",
      canonical: origin + "/section/page/",
      robots: "index,follow",
      openGraph: { "og:image": ["https://cdn.example.test/a.jpg", "https://cdn.example.test/b.jpg"] },
      twitter: { "twitter:card": ["summary"] },
      headings: [
        { level: 1, text: "Sample page" },
        { level: 2, text: "First" },
        { level: 3, text: "Subheading" },
        { level: 2, text: "Second" },
      ],
      mainText: "Sample page First Read this. Next. Subheading Second More Still here.",
      internalLinks: [origin + "/menu/"],
    });
  });

  it("resolves the HTML base, preserves missing and empty alt, and ignores off-site links", () => {
    const page = parsePage(`
      <base href="/base/">
      <a href="child/">One</a><a href="child/">Two</a>
      <a href="https://elsewhere.test/">External</a>
      <a href="mailto:example">Email</a>
      <img src="relative.jpg" alt="A &amp; B">
      <img src="data:image/png;base64,AA" data-lazy-src="/lazy.jpg" alt="">
      <img src="//cdn.example.test/photo.jpg?width=90">
      <img src="data:image/png;base64,AA" alt="Inline">
      <video poster="/poster.webp"></video>
      <a href="/wp-content/uploads/gallery.jpg">Enlarge</a>
      <img src="/_next/image?url=%2Foriginal.png&amp;w=800&amp;other=ignore">
    `, origin + "/old/");
    expect(page.internalLinks).toEqual([origin + "/base/child/"]);
    expect(page.images).toEqual([
      { src: origin + "/base/relative.jpg", alt: "A & B" },
      { src: origin + "/lazy.jpg", alt: "" },
      { src: "https://cdn.example.test/photo.jpg?width=90", alt: null },
      { src: "data:image/png;base64,AA", alt: "Inline" },
      { src: origin + "/poster.webp", alt: null },
      { src: origin + "/_next/image?url=%2Foriginal.png&w=800", alt: null },
    ]);
    expect(page.linkedImages).toEqual([origin + "/wp-content/uploads/gallery.jpg"]);
    expect(page.canonical).toBeNull();
    expect(page.description).toBeNull();
  });

  it("keeps JSON-LD blocks in order and reports malformed data without losing the page", () => {
    const page = parsePage(`
      <script type="application/ld+json">{"@graph":[{"@id":"#article"}]}</script>
      <script type="application/ld+json">{</script>
      <script type="application/ld+json; charset=UTF-8">
        [{"@type":"Article","url":"/article/?ref=sample"}]
      </script>
      <header>Menu</header><article>Page text</article><footer>Footer</footer>
    `, origin);
    expect(page.jsonLd).toEqual([
      { "@graph": [{ "@id": "#article" }] },
      [{ "@type": "Article", url: origin + "/article/" }],
    ]);
    expect(page.invalidJsonLd).toBe(1);
    expect(page.mainText).toBe("Page text");
  });

  it("retains Yoast search placeholders and public avatar options in JSON-LD", () => {
    const graph = {
      target: { urlTemplate: origin + "/?s={search_term_string}" },
      image: { contentUrl: "https://secure.gravatar.com/avatar/demo?s=96&d=mm&r=g" },
    };
    const page = parsePage(`<script type="application/ld+json">${JSON.stringify(graph)}</script>`, origin);
    expect(page.jsonLd).toEqual([graph]);
    expect(page.internalLinks).toEqual([]);
  });

  it("strips actual search terms and unknown avatar parameters", () => {
    const page = parsePage(`<script type="application/ld+json">{
      "urlTemplate": "/?s=example",
      "image": "https://secure.gravatar.com/avatar/demo?s=96&d=mm&r=g&other=ignore"
    }</script>`, origin);
    expect(page.jsonLd).toEqual([{
      urlTemplate: origin + "/",
      image: "https://secure.gravatar.com/avatar/demo",
    }]);
  });
});
