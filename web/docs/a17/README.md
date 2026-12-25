# A17 · Project photos and the owner desk

## Baseline and review queue

[photos.csv](photos.csv) covers 150 destinations in the public A1 snapshot. Each original non-inline filename used by these pages was matched to an image or a linked image from A1. The original category describes the asset in WordPress. It does not certify authorship, consent, quality, or where the picture was taken. No archive, unreviewed file, face, address, or CRM record belongs in this directory.

| Template | Pages | Finding |
| --- | ---: | --- |
| Primary services | 98 | 15 contain a photo, 6 a drawing, with laminate and LVP in both groups. The other 78 have no project example in the import. |
| TV and TV brands | 6 | The TV landing page has project photos. Samsung reuses the one which shows a Samsung screen. The other four have none. |
| City services | 10 | No local photo yet. Use both the primary service path and the exact city in the CSV. |
| Cities | 35 | 34 contain images, some reused. The original pictures are restored. Highlands Ranch lacks a project photo. |
| Gallery | 1 | Twelve linked images. The original background is restored. Keep the mailbox number concealed. |

The owner had the 88 drawn mascot posters removed on December 25, 2026. A service without a matching project photo shows the team photo, and the preview image and structured data of each page name a photo it shows. Never infer a job location from a reused hero. The [restored photos](../a7/photos-needed.csv) have the owner's approval for their existing use. The original gallery background is back in place. Review the [mailbox exception](../../content/substitutions.json) and [remaining brand files](../a5/assets-needed.csv) separately. Keep masked numbers hidden. The mailbox example on the house number page warrants a separate, privacy-safe reshoot.

The owner desk at `/admin/` highlights primary services with fewer than three examples, using the initial 20 priorities for ordering. It also lists withheld items and approved local slots. Compare a page with the current CRM approvals before arranging a reshoot. Include the leak repair even though the toilet service already shows a valve replacement. For a weak image, flag the public page under Reshoot list and mark it done after review. This private list stores a path, status and revision time only. The checklist counts curated service examples and local completed uploads. It cannot see external approvals or judge whether two photos cover the same view. The lead panel shows counts, latest delivery and oldest pending age. Booking conflicts are excluded. No contacts, messages, tracking identifiers or lead photos appear.

## Adding service photos

1. In **Website desk → Project photo**, choose the exact service and city. Review the numbers under **Approved here** before selecting an unused photo number from 1 to 6. Reusing a number replaces only that example for the selected service and city.
2. Select the photo type, upload one image, complete the review and save. Use separate numbers for different views. Check the service page, any matching city and section, and `/gallery/`. The thumbnail crops to 4∶3. The viewer shows the entire approved frame.
3. Use the withdrawal control beside a specific number to remove that publication. A replacement never revives an earlier version. The site keeps its reviewed base gallery and uses the home-page team photo where it lacks matching work.

Existing single-photo records read as number 1. The first write upgrades the local table in a transaction without rewriting image data. Services and sections show up to six recent local examples ahead of the curated selection. City pages select the most recent local example. The general gallery includes up to 18 recent local examples, eligible CRM photos and the curated portfolio. Service and city associations always use the actual assignment. No automatic inference of brands or locations is allowed.

## Publishing boundary

* All new display, upload, private reads and webhook entry points are off by default. The default build uses only the reviewed local portfolio. Tests alone use a loopback fixture with disposable data. No account or credential comes with the app.
* Production display requires a separate decision after migration and explicit `SITE_PHOTOS=enabled`. Local approvals require private storage and the owner gate. Remote approvals additionally require the existing server-only CRM read configuration. Revalidate the affected paths when changing switches. Never enable the fixture in a shared environment.
* Before any real use, an independent private reverse proxy must authenticate only the owner, protect both `/admin/` and `/api/admin/`, strip any incoming `X-Site-Admin-Gate` header and insert its own proof on authorized requests only. Isolate the origin, preserve the canonical Host, restrict upload size and rate and disable caching, analytics, request body capture and header logging. The application checks `SITE_ADMIN_MODE`, `SITE_ADMIN_GATE`, Host, and for writes the exact Origin and Fetch Metadata. These are deployment prerequisites. This change sets up no access. `SITE_ADMIN_ORIGIN` only applies to the keyless local test.
* `SITE_DATA_DIR` must be a separate existing owner-only directory (0700) outside the checkout, public assets, caches and lead queue. Use a single persistent volume for SQLite, restrict backups and define a retention policy before accepting real data. A new approval or withdrawal appends a revision. An old form cannot withdraw a newer revision. Withdrawing presentation does not erase the review history. Original uploaded files and names are never stored.
* Check the image yourself, including reflections, faces, signs, screens, names, license plates, house numbers and addresses. Confirm project, service, city, usage rights and website approval. Reject stock pictures. Only crop, level, adjust light and white balance. Reject a poor result and add it to the next shoot. A customer photo requires explicit permission and the visible label “Before”. For mixed product lines at Lowe’s, Sam’s Club and ClosetMaid, approve only furniture projects for the website. Furniture brand examples require completed work with “Furniture assembly · our project”.
* Local uploads accept a single JPEG, PNG or WebP, at most 12 MiB and 36 megapixels, minimum side 360 px. The server checks the actual format, rejects multiple frames, orients, downsizes and encodes WebP without metadata. Visual privacy requires a human reviewer. The displayed frame uses cover cropping. Clicking opens the full approved frame.
* An approved completed example can replace a service fallback or city illustration. Real city hero photos remain intact, with new local examples below. A Before image only appears as a separate example. A current local slot takes precedence for its service or city. The gallery can show both sources. Removing the approval invalidates the local scope. Every image request rechecks the currently approved bytes with caching disabled, including on a stale page. If the source is unavailable the direct URL fails closed. Never cache the image route at the edge or allow arbitrary third-party image proxies.

## Read and refresh contracts

The authenticated server requests `GET /api/v1/site/photos` with `service` (canonical public path), `city` (directory spelling), or both, or `GET /api/v1/site/gallery` for the gallery. Return an object with only `items`, up to one matching image or four gallery images. Each item contains only the following fields.

| Field | Required value |
| --- | --- |
| service, city | Known primary service path and one exact service area city |
| kind | `project` or `before` |
| approved, privacyReviewed | Both `true` |
| consent | `true` required for a Before image |
| webp | Canonical base64 of a single metadata-free WebP up to 300 KiB |

The site validates association and re-encodes the file even if the source already stripped EXIF. Return only approved photos, never a raw file URL, customer or job identifier, name, address, date, caption, filename, notes or coordinates. The site constructs alt text from its public service labels. The photo URL is same-origin and includes a fingerprint of the sanitized item. Recheck reads with `Cache-Control: no-cache` against current approvals, bypassing any CRM response cache.

For C5 and C7, an authenticated, bodyless `POST /api/site/refresh?feed=photos` can expire a cached public feed. The other accepted feed names are `jobs`, `reviews`, and `prices`. Only the production reader accepts the separate server-only `X-Site-Refresh` proof from `SITE_REFRESH_SECRET`. Keep the secret and all request headers out of logs. The caller cannot supply an arbitrary cache tag or page. The next request refreshes the feed. Ordinary ISR remains the fallback.

The offline build never reads from the CRM. Its initial HTML has no CRM fetch tags. Each accepted notification also marks the public paths that consume the named feed for regeneration on their next visit, including the home page for reviews and the booking directory for prices. The server derives these paths from the local page catalogue. It does not crawl the site or contact the CRM during the webhook. The home and content pages have a five-minute regeneration interval if a notification is missed.

## Offline verification

Run `pnpm exec vitest run src/server/photos/photos.test.ts` and `pnpm verify:public-blocks --layout` in sequence from `web/`. The latter tests real local HTTP, raw HTML, matching and mismatched city filters, no flag, revocation, file metadata, cross-origin denial, local owner upload, gallery, brand caption and return of the original illustration. A flat color is a synthetic file fixture only. Development captures stay in ignored reports. The disconnected build tests the closed routes separately. Keep A7 pending until approved data and the remaining migration differences have been checked.

## Local result

The disconnected build passed the 182-page checks. All 181 original main elements matched the 3b version after excluding scripts. All 181 A7 rows matched the [3v baseline](../seo-3v/seo-parity.json), including titles, descriptions, H1, canonicals and text checks. The release gate still exits 1 with 132 previously flagged pages and four pending production CRM checks. Local fixture coverage cannot clear those gates.

The [mobile lab report](performance.json) compares three visits per page with the A13 replay of the public A1 snapshot. All 10 median LCPs were lower. The largest medians were 1,469 ms LCP, 0.00079 CLS, and 176 ms for the separate interaction measurement. Scripts reached 17,517 bytes compressed. Seven of 30 individual interaction visits exceeded 200 ms, up to 392 ms, in menu or search interactions. The median budgets passed. These controlled measurements cannot establish field INP. No live counters ran in this sample.

The server build checks its own file lists and symlink targets. Inventory data, reports, local environment files, test output and private storage must stay out of those lists. Docker still accepts only explicitly allowed sources.
