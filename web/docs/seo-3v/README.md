# Structured data and the launch decision

**Launch is blocked.** The [A7 document report](seo-parity.html) and [machine-readable report](seo-parity.json) compare the unchanged, private A1 snapshot with a local production-mode server. The 181 original routes still return HTTP 200. A separate check includes the new partners page. No remote validation service, real customer record or vendor tag was used.

## What passed

- Both staging and production builds validated server HTML for 182 regular pages. The service data identifies its local provider. The footer agrees with the business name, phone, address and hours. Article headlines and publication data accompany BlogPosting. Every internal public page has a breadcrumb list.
- The FAQ extractor reads visible question headings in the FAQ section and accessible expandable answers, in page order. There are 1,345 pairs on 151 pages. The build compares every question and answer to server HTML. The offline JSON-LD tests expand all templates and check source IDs. Search and confirmation pages stay out of the public maps.
- An eligible booking creates one Offer linked to the original Service by ID. The same integer amount in cents feeds the link, the picker and the USD minimum. Test cases cover a one-cent mismatch, a duplicate, an unrelated service, no slots and an invalid amount. Empty CRM inputs produce no price and no Offer. The separate raw HTML check of approved sample locations remains pending.
- Automatic links are disabled in `src/config/features.ts`. The empty slot renders no node even if given candidates. Comparing the serialized main element of every original page with the previous build after removing scripts gave 181 identical results. The JSON-LD script itself changed. Existing service and neighborhood links stay in the source. Wait at least 2–3 weeks after cutover, verify stability and obtain a separate decision from Tim before enabling any automatic links or publishing changes with the editor.
- The deferred counters row uses the [previous local consented run](../seo-3b/performance.md). Repeat it for the release candidate. This run cannot measure vendor delivery.

## Why the original comparison still blocks release

49 original documents pass all strict comparisons. The remaining 132 have one or more differences. These counts overlap.

| Field | Pages | Follow-up |
| --- | ---: | --- |
| External images | 65 | Resolve 190 placements of 114 missing assets in the [image manifest](../a5/assets-needed.csv). |
| Alternative text | 5 | Obtain approved safe replacements for [the affected images](../a7/photos-needed.csv). |
| JSON-LD | 121 | Review the FAQ differences below. All other source graph nodes still match under the A7 rules. |

The original JSON-LD comparison still checks order, literal text, required properties and stable IDs. The additional diagnostic classifies old entries without changing failures or the exit code. It uses each new pair at most once.

| Category | Original entries |
| --- | ---: |
| Exact pairs | 908 |
| Spaces, punctuation or typography | 133 |
| Repeated request notice now beside the submit button | 105 |
| One plugin entry represented three consecutive visible pairs | 19 |
| Missing from the visible page | 1 |

The visible copy also includes 142 pairs without a corresponding source entry. These explain the resulting total of 1,345 after splitting 19 entries and excluding the missing one. Some pages have additional pairs before their first historical entry. A reordered sequence remains a strict mismatch.

On `/services/handyman-repairs/laminate-lvp-installation/` the historical plugin referred to a tile installation page absent from the inventory. Its question was missing from the visible FAQ. Confirm the service, public destination and approved answer with Tim before including it in visible content. The original archive is unchanged. Do not add hidden text to match a plugin or waive the gate by editing the snapshot.

## Reproduce

Follow the [A7 guide](../a7/README.md) for staging and production-mode loopback runs with the same inventory. Run `pnpm test`, `pnpm build`, `pnpm e2e` and `pnpm screenshots` in staging mode. The production-mode build must run separately with the server stopped. A fresh release comparison needs both the counter report and a reviewed list of sample paths for all four CRM blocks. Any pending row or failed document keeps the command at exit code 1.
