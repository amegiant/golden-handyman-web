# Golden Handyman web tools

Use Node.js 24.5 or later and pnpm 11.25.0 from the `web/` directory.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

The build compiles the TypeScript inventory tools. Vitest uses synthetic HTML and
sitemaps without network access. Its 181-page scenario also checks an unlisted
page, a redirect, a broken link, a missing H1 and a duplicate title.

## A1 public inventory

Run one process at a time. The live command starts at the public Yoast sitemap
index on golden-handyman.com. Allow at least four minutes per run.

```sh
pnpm inventory --live
```

Run the same command again to check for byte-for-byte agreement. It preserves
existing files and exits with an error on differences. Before intentionally
refreshing an older snapshot, move the entire `inventory/` directory to a
private backup outside the checkout.

- `inventory/live.json` stores sitemap membership, requested and final URLs,
  HTTP statuses and parsed content. The headings follow document order.
  Images include embedded data, lazy sources and video posters. A missing alt
  attribute is null. An explicitly empty alt is an empty string.
- `inventory/report.md` lists missing H1s, duplicate titles, broken internal page
  links, redirects and invalid JSON-LD. The command requires at least 181
  distinct sitemap URLs serving HTML with HTTP 200 before saving.
- Both files stay local. The snapshot can contain public review text and
  personal information. Keep it out of Git and review reports before sharing.
  See the [reviewed A1 report](docs/a1/report.md) for the initial findings.

The reader makes sequential same-origin GET requests at least 1.05 seconds
apart, including sitemap and redirect requests. It sends a dedicated user
agent, omits credentials and avoids administrative endpoints. It follows
public HTML links, including numeric WordPress post URLs. It skips arbitrary
query parameters, fragments, feeds, forms and external destinations. Media
references are recorded separately and their availability is not tested.
No page scripts run during the crawl.

The reference screenshots in `docs/a1/` show the first viewport of the public
home page and the garbage disposal installation page at 390 and 1440 pixels.
They were rendered from saved public HTML and first-party assets with
JavaScript and third-party networking disabled. A privacy mask covers the
team photograph.
