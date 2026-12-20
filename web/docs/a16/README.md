# Local work and the service-area directory

The [46 routes](routes.csv) are the original 35 city pages, 10 city-specific service pages and one area directory. The city names and six regional groups are checked against the original Service Areas directory. The overview uses area-wide totals and labels rather than assigning work to a made-up city. No additional city URLs were generated.

The server inserts a section after the introduction only when it has eligible data. Existing copy, service lists, hand-authored links, imagery and estimate forms remain in place. The simple service-area diagram highlights an existing regional group. It is schematic and uses no customer locations or third-party map resources. Nearby towns are selected editorially and shown as plain text. The separate automatic linking feature stays off.

## Read contract

The site server alone reads the following authenticated endpoints. Credentials never belong in an example request, an image, a browser response or a URL. The default is disconnected. A network failure, redirect, oversized feed or malformed record must leave the original page usable. The diagram appears with the ZIP list. Jobs, popular services and public reviews can disappear independently.

| Source | Public response used by the site |
| --- | --- |
| `GET /api/v1/site/jobs?city=…` | `city` equals the requested public city. Omit the parameter for the area overview and return `city: null`. Each member of `jobs` contains only a recognized service `path`, a Denver-local `month` in YYYY-MM form and `completed: true`. |
| Same response | `popular` is a ranked list of distinct service paths derived from completed work. `zips` is a separate array of five-digit strings from completed work in the requested area. Never attach a ZIP to an individual job or review. |
| `GET /api/v1/site/reviews?city=…` | Overall numeric `rating` and `count`, plus `items` with `source: "GOOGLE"`, `approved: true`, `privacyReviewed: true`, the exact public `text`, optional known `city` and `services` as local service paths. Omit the city parameter for a general selection. |

Server reads have a 3-second timeout and 256 KiB limit for each JSON feed. Job data is cached for one hour and public reviews for one day. The site uses the original Service schema to resolve labels. Foreign URLs, unpublished paths, unrelated city-specific links, dates in the future and identifying job fields are rejected. The recent list requires at least three eligible jobs and shows up to six, most recent month first. Popular services also show at most six. ZIP+4, addresses and individual job locations are ineligible.

An approved local review with a confirmed city takes priority. Otherwise an unassigned public review is shown under **Google reviews**. On services, relevant reviews appear first. The summary is labeled as the overall rating. An aggregate without approved quotes can populate the trust line but cannot create a quote. Existing public quotes remain intact. Do not pass author, customer, account or order identifiers. Human review of the exact text at the source is required. Additional text filters cannot establish anonymity on their own.

## Local checks

From `web/` with dependencies installed, run the following commands sequentially.

```sh
pnpm exec vitest run src/server/local-work.test.ts src/components/LocalWork.test.tsx
pnpm verify:public-blocks --layout
```

The first command renders each of the 46 original documents twice and compares the HTML after removing only the new blocks and aggregate rating. It tests the original heading order, body text, links, mapping, privacy and failure states. The second starts an isolated development server and an ephemeral HTTP server on loopback. It uses `curl` on Denver, Aurora and Centennial and checks that jobs, review text, service links and ZIP lists are present without JavaScript. It also checks the directory, a nested service, a general review fallback, a price matching the linked Offer and a provider outage. The optional layout check opens local Chromium without scripting on 390 and 1440 px. Fixture captures stay in ignored `reports/public-blocks/`.

The test adapter works only in development, only on IPv4 loopback and only without a site credential. The runner is excluded from the Docker build. Synthetic examples are not business records. No access to production services, transactions or customer contacts is needed. Recheck the approved CRM locations separately using [A7](../a7/README.md) after authorization. Automation must never use test rows to clear a pending production check.

## Snapshot result

On the disconnected build, all 181 per-page JSON results were identical to [the 3v comparison](../seo-3v/seo-parity.json). Comparing each serialized main element without scripts also found no change. The 182-page build check passed. The release command still exited with code 1. The previous FAQ and image differences affect 132 pages, and the four approved CRM location checks remain pending. The consented counter row used the existing 3b lab report. Repeat the lab against the final candidate.
