# Partners

The public directory starts empty. An empty array leaves the page, main menu link and partnership form usable. The page is listed once in the page sitemap. The original 181-page migration inventory remains unchanged.

## Add an approved listing

Edit `web/content/partners.json` in a pull request. Each item is one public company profile. Publish only information approved for this public repository. Omit drafts and private contact details entirely, even when a flag is false. The flags control rendering and cannot make committed information private.

| Field | Meaning |
| --- | --- |
| `approved` | Boolean. Only an explicit true publishes the profile |
| `name` | Approved business display name |
| `description` | Short approved English description |
| `url` | Public HTTPS link without credentials, query parameters or fragment |
| `logoApproved` | Independent permission for the logo |
| `logo` | Optional local path under `/media/partners/` with a lowercase file name, standard image extension and no subdirectories |

Keep any approved logo under `web/public/media/partners/`. Review image rights and remove private metadata before adding the file. Duplicate destinations, missing required fields and unsafe URLs are skipped. An absent or unapproved logo leaves a text listing. A profile never implies a referral code. Codes are managed separately in CRM.

## Requests and referrals

The latest valid `?ref=` value wins. It may contain 1 to 64 letters from the English alphabet, numbers, hyphens or underscores. Only the code and expiration time are kept in first-party local storage. Ordinary visits do not renew the 30-day period. Expired or invalid entries are ignored. When storage is blocked, attribution is limited to the available browser context. A code is a marketing label and grants no privileges.

The application form sends company, required email, optional phone, reply preference, activity and managed property count. Zero is valid. It uses the same anti-spam checks, delivery queue and idempotency rules as estimates. Its lead has `source=REFERRAL` and a structured `partnerApplication` with `company`, `activity` and integer `properties`. An estimate or time request following a referral stays `source=WEBSITE` and carries `partnerCode`. C3 and C6 complete the CRM side. The recipient must validate the submitted code against its own directory.

## Local checks

```sh
pnpm test src/content/partners.test.ts src/lib/sitemaps.test.ts src/server/leads/http.test.ts
pnpm build
pnpm exec playwright test e2e/partners.spec.ts
```

Fixtures stay in the browser or in a memory database. Tests cover empty and unapproved data, a missing logo, referral persistence across tabs, expiration, invalid values, notification-free submission, the conversion event and the canonical sitemap entry.
