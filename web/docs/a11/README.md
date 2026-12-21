# Measurement and consent

## Verify locally

Use synthetic data on loopback. The default configuration is off.

```sh
pnpm test src/server/analytics.test.ts src/server/leads/http.test.ts
pnpm build
pnpm exec playwright test e2e/analytics.spec.ts
ANALYTICS_MODE=debug LEAD_MODE=demo pnpm start
```

On the local page choose **Allow** and inspect `window.dataLayer` in DevTools. Debug mode appends in-memory events without loading vendor scripts. Reload to clear this trace. Choose **Cookie settings** in the footer to change the decision. Open an isolated browser profile for a fresh decision. Browser tests intercept all external requests, exercise opt-in, refusal, withdrawal and use synthetic field values. Screenshots show the banner with the optional matching choice in the [mobile](./consent-390.png) and [desktop](./consent-1440.png) layouts.

## Event contract

Each event includes a path without a query or fragment and a first-visit source label. Service pages include `service_slug`. Marketing click IDs, referral codes, raw referrers, names, free text, addresses, files and field contents are excluded from these events. Ad matching is a separate optional feature. The form works without consent. The Global Privacy Control signal disables optional measurement.

| Event | Trigger |
| --- | --- |
| `page_view`, `service_view` | Consented page and service views |
| `call_click`, `sms_click` | Phone and text links, including the contact bar |
| `estimate_start` | First focus in the estimate form |
| `photo_upload` | Successful local preparation of photos, with the count only |
| `price_view`, `booking_slot_view` | First visible price and window picker on the page |
| `book_click` | Visit request link |
| `estimate_submit`, `booking_submit`, `partner_apply` | Acknowledged request of the corresponding type |

A saved request is the conversion. Confirmation, payment and work completion are separate business events. The server derives an event ID from a random request reference. Repeated receipts keep the same ID. The thank-you page does not create a second conversion. The Meta browser and server Lead events share the ID. The server callback runs once after the first durable receipt with measurement consent. It uses only the Meta browser identifier when available, the event ID, time and public page URL. There is no upload of contact details to the server conversion API. This optional callback is best effort. A tracking failure cannot reject a receipt or delay CRM retry.

## GA4 on the public website

Configure only the existing web stream with `ANALYTICS_MODE=enabled` and `GA4_ID`. Keep advertising and other providers unset. The browser loads the Google tag after consent, with advertising storage, ad user data, personalization and Google signals disabled. A recognized search engine contributes only its HTTPS origin. The site excludes incoming parameters, other referrers and form values from the Google event payload. Direct and unrecognized sources may therefore look alike.

Google receives one explicit `page_view` for the initial page and one `service_view` for an applicable service. The internal call event maps to `phone_click`. An acknowledged estimate or visit request maps to `generate_lead` with a `lead_type` of `estimate` or `booking`. There is no second GA alias for that receipt. Partner applications stay separate. The last 32 accepted receipt digests are checked within the browser tab to suppress repeated acknowledgments. If session storage is blocked this protection is limited to the current document. A click, an analytics event and a confirmed CRM delivery are separate observations.

Verify with a synthetic response, request interception and an isolated test browser. No production form submissions. Confirm navigation, decline, withdrawal, GPC, one stream and one page view per document. Do not place the measurement identifier in the public source.

## Configuration for authorized environments

Keep the values in `.env.example` blank. Production requires both `SITE_ENV=production` and `ANALYTICS_MODE=enabled`. Only validated public identifiers are available from the same-origin configuration endpoint. Leave unused providers unset. Debug mode is disabled on production.

| Setting | Use |
| --- | --- |
| `GTM_ID` | Google Tag Manager container. Avoid forwarding events to destinations already configured directly. |
| `GA4_ID` | GA4 measurement ID. Page views are explicit. Disable duplicate automatic navigation tracking. |
| `GOOGLE_ADS_ID`, `GOOGLE_ADS_LEAD_LABEL`, `GOOGLE_ADS_CALL_LABEL`, `GOOGLE_ADS_BOOKING_LABEL` | Separate ads conversions for requests, call clicks and preferred visit requests. A click is not proof of a connected call. |
| `GOOGLE_ADS_ENHANCED` | An explicit enabled setting exposes a second unchecked opt-in for normalized SHA-256 matching using only the selected reply method on the Ads conversion. Hashed contact information remains sensitive. Keep this off pending approval. |
| `META_PIXEL_ID` | Meta Pixel. Automatic field configuration is disabled. |
| `META_GRAPH_VERSION`, `META_CAPI_TOKEN` | Server-only API version and authorization. No token goes to browser settings or request URLs. |
| `CLARITY_ID` | Clarity project. Request forms carry a masking attribute. Require strict masking in the project and review a synthetic recording before activation. |
| `GOOGLE_SITE_VERIFICATION` | Optional public homepage verification field at production build. A1 found a Google verification tag on the home page. The value was excluded from this repository. |

Before any live use, review the privacy notice, vendor settings, consent and retention terms with the owner. Check Google Tag Assistant, GA4 DebugView, Ads diagnostics, Meta Test Events and Clarity in an approved non-customer environment. Confirm a single receipt per request and no extra tags on decline. Confirm Search Console access and business profile ownership with the authorized owner. Do not change DNS for these checks. The public phone number is unchanged. No accounts, IDs, tokens or paid services were set up here.

## Script scheduling

Google tags run asynchronously after the interactive document and consent. The single Google tag configures both GA4 and Ads. Pixel and Clarity wait for the load event and idle time. Pending insertions recheck permission and are cancelled on withdrawal. No vendor script is present in the original HTML. The [consented performance lab](../a13/README.md#consented-run) tests both loading phases on loopback.
