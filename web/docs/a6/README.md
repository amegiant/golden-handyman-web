# Search metadata and legacy URLs

The public path list stays in `content/paths.json`. The site's published URLs in metadata and sitemaps always use the public origin. The static index at `/sitemap_index.xml` lists three maps.

| Map | Included paths from the December inventory | URLs |
| --- | --- | ---: |
| page-sitemap.xml | All other public pages | 167 |
| post-sitemap.xml | Blog index and nine dated articles | 10 |
| category-sitemap.xml | Four category archives | 4 |

The future partners page belongs in the page map only after it returns 200. Search, 404s and removed endpoints stay out of the maps.

## Redirect policy

`redirects.json` holds same-site destinations. A null value means there is no suitable destination. Show the regular 404 page with search and a phone link. Each of the nine dated article feeds redirects to its own article with a single 301. Comment feeds return 404. The 176 post and page IDs and four category IDs came from public HTML body classes. Both `?p=` and `?page_id=` resolve the same ID. The public blog archive has no visible page ID. Don't infer one from menu or taxonomy IDs. Unknown positive numeric references return 404 even when the query is on the homepage. The internal rewrite drops the obsolete query and preserves the requested address in the browser. If an approved list of additional historical URLs becomes available, add verified old ID and public path pairs to the table. Other missing pages return the normal 404.

The proxy handles GET and HEAD only. The redirect destination never comes from an arbitrary URL parameter. Search terms go to the first-party search route. Old upload locations resolve directly to local files, including the two logo paths referenced in structured data. The company logo's image data is unchanged. Removing embedded metadata left every decoded pixel identical.

## Graph and crawl checks

Use the sanitized graph from each document. Preserve original identifiers, properties and type membership. Extend the publisher or local provider with the business details and give the dated articles the additional BlogPosting type. There is no aggregate rating in the source graphs. Do not invent one. The author reference uses the public business identity, with the former external account details omitted.

Run from `web/` with the normal environment. Use local loopback only.

```sh
pnpm test
pnpm build
pnpm e2e
pnpm screenshots
```

The suite checks every redirect and all schema graphs. In the default build the global HTTP header blocks indexing. Keep the source robots metadata in the HTML. Only an explicit production build should remove the global header. To verify the release behavior without publishing, use `SITE_ENV=production pnpm build` then `pnpm start`. Check the headers on loopback and stop that process before rebuilding with the defaults. Do not make a staging address public without separate access protection.

## Historical service pages

The pre-migration WordPress check on 2026-12-21 found 140 permanent service redirects. There were 63 under Centennial, 72 under Greenwood Village and five for other service paths. The site returned 410 on two former tile installation pages. The table preserves the observed destinations, including the old TV and flooring slugs. The city hubs and current service pages keep their own URLs.

Use exact paths only. Do not generate a city-wide wildcard or infer a redirect from a matching slug. The proxy handles slash variants in one step, ignores obsolete query parameters on these aliases, and leaves unknown paths to the usual 404 handler. Retired URLs have a short 410 page with a link to the service directory. They do not enter the sitemap.

Repeat the route checks through the actual HTTPS reverse proxy when switching serving stacks and after deploying routing changes. Confirm each 301 resolves directly to an indexable 200 on the public origin in production mode. Verify both 410 responses and a made-up 404. Keep preview access controls and the staging noindex header in place. The app tests only exercise loopback.

### Recheck the migration after a release

Run these checks from `web/` at the revision with the service map. They use a production-mode build. A preview with a sitewide `noindex` header will intentionally fail the destination checks.

- For an existing loopback server, use `node scripts/verify-service-migration.ts --local-port=3000` with the matching port.
- For the public domain, use `node --use-env-proxy scripts/verify-service-migration.ts --public`. The script makes sequential, read-only GET requests. It stops on a 429 or a server error. It never follows a redirect or submits a form.

The initial map contains 140 exact redirects, two retirements, 71 unique destination pages and ten current Centennial pages. Each redirect must name the exact next URL. A response from a different host, a second redirect, indexing restrictions, a missing canonical or a missing main heading on the destination fails the check. A 410 must carry the noindex header. The process reports every mismatch and exits nonzero on failure.

The historical routing change is isolated in `2832496`. It can be reviewed independently of the later content changes. Keep the original migration baseline intact. A clean routing result does not verify the content comparison, the deployed booking flow, CRM delivery or Google's choice of canonical.
