# SEO parity check

## Current finding


Download the [HTML report](seo-parity.html) to open offline or inspect the [JSON results](seo-parity.json). Both contain only public page paths, field labels, array positions and counts.
Launch remains **blocked**. The December 20 public snapshot and the local build have 181 corresponding URLs. 111 pass the document checks. All original pages have the expected 200 status, metadata, heading order, internal links, linked images and core structured data. No page has fewer words. These checks do not prove that every sentence or every pixel is identical.

| Outstanding item | Affected pages | Required input |
| --- | ---: | --- |
| 190 missing image placements | 65 | [114 brand assets](../a5/assets-needed.csv) with approved local files |
| 5 alternative text changes | 5 | [Three original photo references](photos-needed.csv) requiring privacy review |

The report also counts 5,355 third-party review widget image occurrences removed for privacy, nine sanitized author profiles, and 88 duplicate video posters whose actual fallback images are checked. Account details and external review images must stay out of the public content. The media substitutions in [A5](../a5/README.md) still require review even where the alternative text is unchanged.

For an offline handoff use the two CSV files with a ZIP of approved images. Fill in `local_file` with a relative file name for each row. Never send a site backup, database, account export, credentials, contact data, faces, reflections showing people, house numbers or location metadata. If an approved image cannot truthfully use the old alternative text, leave the row unresolved for editorial review. Do not label a different image with the old text just to obtain a passing report.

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
