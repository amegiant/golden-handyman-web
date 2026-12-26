# A18 · Private drafts and reviewed publication

## Edits from the CRM

The owner edits pages in the CRM (Website: texts and photos). The files in `content/` stay the source of every page.
A published edit names the text that it replaces, and `src/content/page-edits.ts` puts it in while the page is drawn,
so no build is needed. An edit whose original text is gone from the file is left out.

- `GET /api/page-copy` lists the pages, or the lines, questions and photos of one page. All of it is public already.
- `scripts/start.ts` asks the CRM for changes every 20 seconds and draws only the changed pages again.
  If the CRM does not answer, the pages stay as they are.
- `/preview/` shows a draft inside the CRM only, for a key that changes with every save.
- `/media/photo/<checksum>.webp` serves the photos that the owner uploaded in the CRM.
- Before changing a line in `content/`, look whether the page has edits: `live` in `/api/page-copy?path=…` is not null.

The rest of this page describes the earlier file-based editor. It stays off.

Editing and publication are **disabled**. Keep them disabled at cutover. Wait at least two to three weeks after switching the domain, check stability and obtain Tim's separate decision. Automatic related links remain independently disabled. This change creates no user account, secret, publication, live service or automation.

## What changes and when

| Stage | Storage | Effect on public pages and maps |
| --- | --- | --- |
| Current migration | Original Markdown and partner page, empty publication ledger | Original HTML, metadata and all maps remain intact |
| Private save after future approval | Append-only draft in owner-only SQLite | None |
| Download for review | Small private JSON file with a public path, base fingerprint and edited fields | None |
| Prepare a reviewed revision | Append a UTC-stamped record to the local checkout for a PR | None on any running server |
| Publish via reviewed PR and rebuilt site | Versioned public changes over the original source | Changed fields and matching XML dates become visible together |

Only the four requested fields are editable. The heading may be absent on the original About and Gallery pages. Leave the field empty there to keep the original structure. A question must end in a question mark. Existing visible pairs stay in order. The empty last pair adds an entry. Keep internal link labels in their original order. The editor never interprets an input as HTML. An original anchor retains its destination and label. The public FAQ schema always comes from the actual rendered pairs. Editorial changes leave canonical addresses, indexing policy, links, credentials, prices and configuration outside the editable schema.

A change to title or description updates the associated social fields. Changes to an article heading also update the BlogPosting headline while preserving its publication date. The document and the containing sitemap share the latest approved change where appropriate. A sitemap index entry reports the newest time among its children. Unedited routes never acquire a build date. The existing `/sitemap.xml` redirects to the index once with HTTP 301.

## Owner and reviewer workflow after a separate decision

1. Review [the A17 access boundary](../a17/README.md) and the [launch checklist](../launch.md). Require the owner-only proxy, private persistent storage and a backup policy. The release switch in `src/config/features.ts` needs a separate reviewed change, including updating the tests that pin the launch state. There is no runtime switch for production editing.
2. Open the website desk and select **Page drafts**. Choose one of 182 public paths. Update the page title, meta description, H1 or visible FAQ. Save the private draft. A conflicting tab or a changed published source prevents a silent overwrite. Older draft versions remain in private storage.
3. Check the saved wording and the source. Verify facts, existing links and prices. Do not add new contact information or job details. Download only the saved changes. Keep the file private outside the checkout. The draft export includes no user, internal revision number, save time or proposed publication time.
4. On a dedicated review branch prepare the content record with `pnpm editor:prepare --reviewed /absolute/private/path/page-review.json`. The local command validates the current base, applies the edits to a temporary in-memory document and records the content revision time once in `content/publications.json`. The timestamp cannot be supplied by an uploaded file. It describes the approved content revision, independent of the delivery date. A draft, repeated build or preview never advances it. A failed write leaves the previous ledger intact.
5. Review the minimal ledger diff for publication rights, privacy and correctness. Submit only approved public copy through a separate PR with a rebuild, metadata, sitemap, FAQ, structured data and visual checks. Preserve A1 as the migration baseline. Treat a deliberate post-launch difference as a reviewed change, never silently waive the comparator. The command does not operate Git, contact a remote service, merge or deploy.
6. Correct a publication with another reviewed revision or revert the change in Git through the same approval process. Retain publication history. Never use the application to edit repository files or upload raw draft storage.

## Local tests

Run the following from `web/` with the other local servers stopped.

```sh
pnpm exec vitest run tests/editor.test.ts
pnpm verify:public-blocks --layout
pnpm ci:quality
pnpm screenshots
```

The test harness exercises draft storage and export on IPv4 loopback with no credentials. It checks the private form at 390 and 1440 px, request origin, stale edits, rendered HTML and unchanged XML. The production guard is never relaxed. The separate in-memory tests simulate all 182 publications, protect existing H1 omissions, preserve links, compare all 1,345 original FAQ pairs, validate the three sitemap types and reject malformed input and stale fingerprints. Docker includes the read-only publication record. The CLI and test data stay out of the image.

## Verification on the disconnected candidate

Both local image modes passed offline checks. The image runs without external networking, the editor and write endpoints return 404, and the publishing command is absent. Both builds checked 26 server trace manifests and 182 public pages. The 181 original main elements without scripts remained the same. All 181 comparator results match the [3v report](../seo-3v/seo-parity.json). Release still exits 1 for the known FAQ and image differences on 132 pages. Four CRM examples remain pending. The local fixture never clears an approval gate.

The [first run](first-run.json) failed on the Centennial synthetic interaction median of 280 ms (296, 280, 112 ms). It stopped before the counters. A nine-visit diagnostic with long-frame observation returned 168, 104, 112, 144, 152, 112, 432, 184 and 152 ms. In the 432 ms visit 399 ms elapsed before the click handler ran. No causal attribution to a specific script was established. These additional measurements are excluded from the gate.

A full rerun of the unchanged quality command and budgets passed. Both mobile profiles recorded lower median LCP than the offline A1 reference on each control page. Each cell below gives the highest page median or the largest compressed script payload.

| Lab run | LCP | CLS | Synthetic INP | JS gzip | Individual interaction visits above 200 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Counters off](performance.json) | 1,550 ms | 0.00005 | 184 ms | 17,517 bytes | 5 of 30, up to 256 ms |
| [Four loopback tags after consent](performance-counters.json) | 1,492 ms | 0.00003 | 200 ms | 20,051 bytes | 4 of 30, up to 560 ms |

The Centennial repeat measured 160, 160 and 176 ms without counters. With the local tags the contact page landed exactly on the median threshold. Retain the initial failure and individual samples when reviewing variability. Repeat on an isolated release runner and check field data after launch. These results cannot predict network time for real third-party providers.
