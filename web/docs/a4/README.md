# Page templates

The app builds 19 sample URLs from the public inventory. Each sample uses
reviewed English copy, the source title and heading, and selected sections.
The gallery and About page retain their original H2. This fixture set is
incomplete for launch, especially the policy and terms excerpts.

| Template | Local path |
| --- | --- |
| Home | `/` |
| Service directory | `/services/` |
| Service group | `/services/plumbing-fixtures/` |
| Service | `/services/plumbing-fixtures/garbage-disposal-installation/` |
| Service areas | `/services/service-areas/` |
| City | `/handyman-denver/` and `/services/service-areas/centennial/` |
| City service | `/services/service-areas/centennial/drywall-repair/` |
| TV and brand | `/tv-mounting-in-the-denver-area/` and its `lg-tv-mounting/` child |
| Gallery and company | `/gallery/` and `/about/` |
| Requests | `/contact/` and `/book-online/` |
| Blog | `/blog/` |
| Post | `/2026/10/09/loose-towel-bar-check-mount/` |
| Category | `/category/bathroom-repairs/` |
| Legal | `/privacy/` and `/terms/` |
| Missing page | `/does-not-exist/` returns HTTP 404 |

## Verification

Run the commands in the [web README](../../README.md). TypeScript checks
the generated graphs against the Schema.org vocabulary in `schema-dts`.
Vitest expands JSON-LD using a local vocabulary context and verifies links,
business references, breadcrumbs and visible FAQ answers. These checks run
offline. They do not submit URLs to a third-party validator or evaluate
Google rich result eligibility. Playwright checks both viewport widths with
JavaScript disabled, including contact form behavior, keyboard access to
FAQ text, and the real status code of missing pages.

## Data and boundaries

All six WebP derivatives use first-party media already published on the
site. They have no EXIF. The home sample uses the wall-mounted television
from the project gallery to avoid publishing the team photograph. Service
illustrations used the drawn mascot until December 25, 2026, when the owner
had it removed. The logo is unchanged.
The test form cannot send data. Review, price, rating and booking data
remain absent without an authorized source. The temporary fixture data
contains no customer reviews or personal contact details.

Full migration, exact SEO parity, interactive estimates, mobile contact
controls and CRM data belong to the following tasks. The service menu still
includes links outside the limited sample set.
