# SEO parity check

## Current review

The [latest comparison](current/README.md) covers both builds, all 181
original paths, the visible FAQ text, page-level explanations and timings.
The original comparison still blocks launch on 121 FAQPage differences.
The separate visible-text check adds evidence for review without changing
the strict result.

## Public pricing

The [pricing amendment](pricing.md) lists the only approved pricing changes.
Both appear separately in the report. The original word counts, metadata,
heading order and all unrelated FAQ entries remain mandatory.

## Follow-up on images

The [photo list](photos-needed.csv) now points to the restored originals.
The [brand list](../a5/assets-needed.csv) maps all 190 placements to local
PNG and WebP assets. Three Amerock placements and one Lifetime placement
use alternate copies with the original alt attributes. The historical
images returned HTTP 403, so matching pixels cannot be confirmed for those
two marks. See the [four placements at both widths](product-marks/).
The [media notes](../a5/README.md) cover the
separate privacy exception for a mailbox with a visible number.
The original reports below are historical snapshots. Do not request the
restored files again or assume image parity from an unchanged file name.

The staging rerun returned 200 for all 181 original pages. All image
and alt checks passed. The historical FAQ graph still blocks 121 pages.
With page scripts disabled, Chromium loaded every local product image
at 390 and 1440 px. All 302 expandable FAQ controls across these two
views opened by clicking their native summaries.
The remaining mailbox substitution is a
separate visual difference on the gallery page. Compare the [About portrait](images/about-1440.png),
[mobile portrait](images/about-portrait-390.png), [gallery](images/gallery-1440.png)
and [mobile gallery](images/gallery-390.png). These screenshots show the
local staging build. No source snapshot or live system was modified.

## Historical A7 snapshot before asset recovery

The [later structured-data comparison](../seo-3v/README.md) records additional FAQ differences. Use a fresh report for the [release decision](../launch.md).

Download the [HTML report](seo-parity.html) to open offline or inspect the [JSON results](seo-parity.json). Both contain only public page paths, field labels, array positions and counts.
The first A7 run blocked launch. It covered 181 URLs and 111 passed the original checks. The table records the image issues at that time. The [current review](current/README.md) supersedes these counts and includes the additional FAQ checks.

| Original issue | Affected pages | Follow-up |
| --- | ---: | --- |
| 190 missing image placements | 65 | [114 brand assets](../a5/assets-needed.csv) now stored locally, including two alternate copies |
| 5 alternative text changes | 5 | [Three original photo references](photos-needed.csv) restored |

The report also counts 5,355 third-party review widget image occurrences removed for privacy, nine sanitized author profiles, and 88 duplicate video posters whose actual fallback images are checked. Account details and external review images must stay out of the public content. The media substitutions in [A5](../a5/README.md) still require review even where the alternative text is unchanged.

For an offline handoff use only unresolved CSV rows with a ZIP of approved images. Fill in `local_file` with a relative file name for each row. Never send a site backup, database, account export, credentials, contact data, faces, reflections showing people, house numbers or location metadata. If an approved image cannot truthfully use the old alternative text, leave the row unresolved for editorial review. Do not label a different image with the old text just to obtain a passing report.

## Run locally

Install packages and run `pnpm build` and `pnpm start` from `web/`. In another terminal in the same directory run `pnpm seo:parity`. The default comparison uses the private A1 inventory at `inventory/live.json` and `http://127.0.0.1:3000`. There are no live WordPress requests in this mode.

- A different loopback port can be supplied with `--target http://127.0.0.1:3100`.
- Only when a fresh read is authorized, `pnpm seo:parity --live` invokes the A1 crawler. Its sequential read rate applies to public sitemaps, HTML and each redirect. It does not replace the saved snapshot.
- A future approved staging origin can be supplied as `--target https://new.golden-handyman.com`. A private local tunnel may be used instead. The script sends no credentials, never signs in and never follows a redirect on the target.
- A failure to fetch a document produces a failed row. Status 0 in a row means that no HTTP response was available. A 301 does not count as 200.

Each run writes a new directory containing `seo-parity.html` and `seo-parity.json` under ignored `reports/seo-parity/`. A comparison with unresolved fields exits with status 1. Keep the full inventory local. The reports contain paths, counts and one-based positions in the original image, link and flattened schema arrays. They omit raw HTML, account identifiers, image payloads, source text and reviewer details.

## What the comparisons mean

The script compares title, description, canonical, robots, Open Graph, Twitter and the complete H1 list. It preserves the combined H2/H3 sequence, permits additions and counts whitespace-separated words with the same parser on both documents. All original internal page and image links must remain.

The graph comparison preserves type membership, stable identifiers and nested fields including service providers, breadcrumb positions, areas, dates and FAQ answers. A public author byline can point to its sanitized author identifier. Missing records, changed answers, duplicate IDs and damaged JSON-LD are failures.

Images match by source and alt together. Localized inline images use the media manifest. A missing brand is a failure even if its text label is visible. For an approved external replacement supply its exact origin and path as a manifest key, with its local src and WebP derivative, and update the affected content. The check does not download third-party images.

## Additional release checks (3b)

The [local production-mode report](../seo-3b/seo-parity.html) and [JSON summary](../seo-3b/seo-parity.json) include these checks. No public switch was made. On this run CRM reads were off, so the four raw HTML checks for approved CRM data are pending. The existing quotes from the public site remain visible. The [counter run](../seo-3b/performance.md) used only local test scripts.

Every `pnpm build` inspects the emitted HTML, route headers, XML files, robots and the public guide. Test the two modes separately. Stop a running local copy before rebuilding. The production check on loopback requires the same setting at build time and server startup. Keep all integrations off for this check.

```sh
SITE_ENV=production pnpm build
SITE_ENV=production pnpm start
```

In a second terminal run `pnpm seo:parity --production`. This default target is still loopback. Without `--production`, the comparison expects staging protection on every regular page and the public text and XML files. The production check refuses test host names, HTTP or meta noindex and noncanonical addresses. Compare a production build to the pre-launch snapshot. After an authorized switch only, an operator can explicitly target the public origin with `--production --target https://golden-handyman.com`. The reader spaces off-machine requests by at least 1.05 seconds, does not use credentials or cookies, and checks each redirect without following an arbitrary destination. Do not use a live crawl as the reference after the switch. For protected staging, run inside its private network through an approved loopback tunnel. Do not remove access controls to run a check.

The page results stay comparable with A1. Separate release rows also cover the partners page, the sitemap alias, all slash alternatives, the six named search agents, the public guide and deferred tags. A failed or pending release row blocks the result even if all 181 document rows pass. The scanner checks raw server HTML before any browser scripts execute.

Supply `--expected reports/approved-blocks.json` to verify CRM placement. This private file maps `reviews`, `jobs`, `price` and `photo` to nonempty arrays of known page paths selected from approved public records. Use only paths. Do not include names, text from reviews, credentials, customer locations, IDs or images. A missing expected block fails and an omitted category remains pending. The audit checks for a quote, linked job with a month, a visible starting price or a local image with alternative text. Hidden elements, templates and serialized application state are excluded.

After building, run `pnpm ci:counters` on an idle local machine and provide `--counters reports/performance-counters.json` to the comparison. Use the report from the build under review. The test requires four deferred scripts on every control. It uses isolated local fixtures, so real vendor network and processing time require a separate authorized check.

## Structured data checks (3v)

The [production-mode report](../seo-3v/seo-parity.html) includes five raw HTML checks for the local provider and services, linked Offer and visible price, internal breadcrumbs, visible FAQ pairs, and BlogPosting. Build validation also runs these checks independently of the private A1 snapshot. The JSON report adds a per-page FAQ breakdown. An unmatched entry is numbered from 1 in the historical FAQ. This breakdown does not exempt any changed source property from the original comparison. See [the review notes](../seo-3v/README.md) for the overlapping launch blockers and disabled automatic links.

## Data-backed locations (A16)

The [area route list and offline checks](../a16/README.md) distinguish the 35 cities, ten local service pages and single directory. Use approved locations from the actual candidate for the release check. A keyless development fixture can prove that a block renders in HTML but cannot approve production data.
