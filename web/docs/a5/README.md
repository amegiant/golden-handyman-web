# Content migration

## Coverage

The base inventory contains 181 public URLs. The 167 page URLs cover 5
main pages, 9 service groups, 98 services, 35 cities, the service area hub,
10 city services, and 9 gallery, directory, booking and TV pages. The post
sitemap includes the blog index and 9 dated articles. The remaining 4 URLs
are categories. The target checkout did not contain a complete Elementor
export. The source for layout, text, metadata and original CSS was the
public HTML captured for A1. No private WordPress interface was used.

Each URL maps to `content/pages/<path>/index.md`. The root uses
`content/pages/index.md`. A JSON front matter block between two lines
containing `---` stores the original headings, social metadata, canonical,
robots, schema, FAQ, image references and page type. The body supports
Markdown and reviewed HTML blocks. Keep copy in English, preserve links and
use `{{business.phone}}`, `{{business.tel}}` and the other fields in
`src/content/public-html.ts` for business data. Edit by pull request. Add
new URLs to `content/paths.json` deliberately.

The reader accepts paths from the manifest, parses Markdown without MDX,
sanitizes HTML and renders interactive regions inside the server output.
Page-specific styles are scoped and stored once in `content/styles.json`.
The common stylesheet is in `src/app/content-base.css`. WordPress scripts,
form submissions, tracking pixels, account identifiers and third-party
image requests are excluded. Test forms retain the visible project fields.
The TV estimator still requires a pricing source and an interaction layer.

## Verification

Run the checks in [the web README](../../README.md). The production build
generated all 181 documents. The A1 reader found the same titles,
descriptions, canonical URLs, H1 and H2/H3 sequences across the collection.
All original internal page links were present. There were no broken
in-page anchors or reductions in word count. The blog guide originally
located outside the main element now appears inside it. The separate A7
report will also compare structured data and image descriptions.

## Privacy and migration exceptions

- The public business email replaces the other mailbox shown on the legal
  pages. About uses the hours from the contact page and footer. Have the
  owner confirm the legal mailbox, hours and experience wording before
  launch. On December 20 the owner confirmed ten years of experience (About now says ten), over 3,500 clients and the hours Monday–Saturday 8:30 AM–9:00 PM.
- Only the nine reviewed public quotes are retained. Names, avatars, profile
  links, identifiers and external scripts are omitted. Source notes remain
  readable in native disclosure controls. No static rating or review total
  is inferred. The article byline uses the existing business name.
- All 201 original upload paths have local files. The About and Gallery
  background photos add three paths from the original stylesheets. `content/media.json`
  also maps 35 inline images to local WebP. The company logo retains its
  original bytes. Golden Spark posters remain visible without video scripts.
  Where the old video poster and its fallback image duplicated each other,
  the new document renders a single image with the fallback alt.
- The owner confirmed the public team photo and the existing photos with
  faces or reflections. The original home image, its social preview, the
  About portrait, both background photographs and the project photos are
  local. The [one remaining substitution](../../content/substitutions.json)
  uses the public mailbox photo with the number already concealed. Keep
  the unmasked image out of the repository. Approval of the existing site
  photos does not apply to new uploads or CRM records.
- [The asset worksheet](assets-needed.csv) lists 114 external brand files
  referenced 190 times across 65 pages. Existing brand names and outbound
  links remain visible. The 112 original files that returned image data
  have local PNG and WebP copies in 186 positions. The original files for
  Amerock and Lifetime returned HTTP 403. Four placements use alternate
  copies of those marks with the original alt attributes. Exact pixel
  parity for these two files remains unverified. All 190 placements load
  local files. The CSV maps historical references without URL parameters
  to the copies used on the site.
  Each asset ID can use one file for all its rows. These are product
  references on existing service pages, separate from the 14 commercial
  location marks on the home page and the new partners directory.

## Safe input for the remaining images

Provide a ZIP of approved public PNG, JPEG or WebP files plus the worksheet
with relative `local_file` paths and exact alt text. For replacement project
shots, include the original public path, page path and the corresponding
approved file without people, house numbers, addresses or geolocation.
Exclude database backups, credentials, contact records, drafts, form
exports, reviews with identities and signed URLs. No server access is needed.

## Optional offline reconstruction

`pnpm import:content <capture-directory> <new-output-directory>` reads the
local, ignored A1 inventory and a matching private HTML archive. The
archive contains one JSON record per URL named with the lowercase SHA-256
of the exact URL. Each record contains `body`, `finalUrl` and `finalStatus`.
The importer makes no requests and does not overwrite tracked Markdown.
It rejects changed reviews and unreviewed first-party media. Both
directories must be outside the checkout. Inspect changes privately before
copying any public documents. Keep raw HTML and the inventory private.
