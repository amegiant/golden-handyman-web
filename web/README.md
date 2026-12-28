# Golden Handyman web

Run from `web/` using Node.js 24.5+ and pnpm 11.25.0. Use
`pnpm install --frozen-lockfile` and `pnpm dev` for local development.
After `pnpm build`, run `pnpm start` to include the public page optimizations.
The development and production commands bind to loopback by default. Keep `SITE_ENV` empty while testing
so responses carry `X-Robots-Tag: noindex`. Local Node does not enforce a password. Keep it private. The [staging guide](docs/staging.md)
covers local Docker checks and a separate password-protected reverse proxy.

## Release review

Tim and Claude can use the [launch and rollback checklist](docs/launch.md) for the two rehearsals,
the switch, the decision to roll back and 28 days of observation. A failed or pending A7 check blocks launch.

## Local verification

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm e2e
pnpm screenshots
pnpm ci:performance
pnpm ci:counters
```

Playwright starts separate local demo processes on ports 3100 and 3106.
Each viewport gets its own in-memory request counter. Run the two browser
commands sequentially. Use the installed Chromium at `/usr/bin/chromium`,
set `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to the local browser executable,
or install the matching browser with `pnpm exec playwright install chromium`.
The screenshot command updates `docs/screenshots/` at widths 390 and 1440.
Vitest uses synthetic inventory data. Neither test suite needs WordPress,
a CRM connection or any credentials.

Lighthouse CI starts the production build on port 3101 and saves its reports
under `reports/lighthouse/`. A separate mobile interaction check uses port 3103.
See [performance checks](docs/a13/README.md). Set `CHROME_PATH` if discovery fails. Leave
`LIGHTHOUSE_LOCAL_CONTAINER` unset by default. Setting it to `1` runs Chrome
without its inner sandbox for the loopback-only checks in an isolated
container that cannot run sandboxed Chrome. Never use that option against
external sites.

Public contact details, the four ratings and the number of reviews shown on
the pages are in `src/config/business.ts`. The site uses one typeface, locally served Poppins
from Fontsource, with its license in `public/licenses/poppins.txt`. The system
fallback in `src/app/globals.css` has matching metrics, so the text does not
move when the font arrives.

## Editing public pages

- The request form has no list of services and no question about how to reply.
  It takes the project details, photos, an email address and a ZIP code. A
  request from a service page carries that service in a hidden field.
- After changing the text, title or description of a page, set its date in
  `content/updates.json`. The sitemap publishes it as `lastmod`.
- The answer to "How much does ... cost in Denver?" opens with a sentence that
  names the company and holds the starting price and the visit minimum from the
  CRM price list.
  Only the pages in `approvedAnswers` in `src/content/service-prices.ts` have it.
  The owner approves each page separately. `priceAnswer` writes it. Without a
  price the answer stays as in the file.
- `src/lib/indexing.ts` names the pages kept out of search results and sitemaps.
- `content/google-reviews.json` keeps real Google reviews word for word, with
  the first name, the first letter of the last name and the month. The
  `jobs` and `groups` fields match a review to service addresses, so a page
  shows the closest one first.

- Line icons live in `src/config/icons.ts`. Rules in `src/content/icons.ts` match
  an icon to a service address or to the words of a question, so new pages and
  questions get one without extra fields. Licenses are in `public/licenses/`.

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
