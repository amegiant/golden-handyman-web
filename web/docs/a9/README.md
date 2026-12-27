# Website requests

## Local verification

Compare the local captures for [an estimate](forms/estimate-390.png),
[a booking request](forms/booking-390.png) and [a partnership request](../a12/partners-390.png).
All three require email. A phone number is optional. The forms send
Email as the reply preference. The captures use a simulated
calendar and local form configuration. No form was submitted.

The default is off. A disabled or incomplete installation returns HTTP 503 for submissions. No credentials, external messages or CRM calls are needed for these checks.

```sh
pnpm test src/server/leads
pnpm build
pnpm exec playwright test e2e/lead.spec.ts
```

The Playwright server sets `LEAD_MODE=demo` on loopback. It uses a memory database and a receipt stub. The sample email domain is `example.invalid`. The demo rejects normal contacts and is unavailable in the production site mode. Do not use real contact details or photos for testing.

The automated checks include a file-backed SQLite restart, two workers claiming the same reference, repeated delivery after a failed receipt, a failed upload, a failed alert, a database write failure and three types of spam checks. Browser tests verify cross-page attribution, a single same-origin POST and the noindex thank-you page. They also verify that the API path does not redirect.

## Contact fields for website requests

Every estimate, time request and partner inquiry requires one valid email
address. A US phone number is optional. The forms send a hidden `reply=Email`
field even when a phone number is provided. The API also accepts Call or SMS
with a valid phone number. Saving a preference does not trigger a message.

Use `email`, optional `phone` and `reply` (Email, Call or SMS) with
`POST /api/lead`. A phone alone or a previous `contact` field cannot replace
the email. The server validates both supplied fields before checking a
booking or writing the retry queue. It preserves pending records and the
existing CRM endpoints. The demo accepts only `@example.invalid` plus an
optional sample number such as 303-555-0101.

Run `pnpm exec playwright test e2e/lead.spec.ts e2e/partners.spec.ts e2e/booking.spec.ts`
after building. Test email alone, an invalid email and an optional number
entered and then cleared. Keep real contact information out of test runs.

## Receipt and retry contract

1. The form requests a start time and availability from the local server. Only a random request UUID, source fields and the first landing path may be remembered in session storage. A retry uses the same reference.
2. `POST /api/lead` accepts multipart data or JSON without files. The server checks origin, request size, proxy IP rate, hidden field, elapsed time, contact type, ZIP and message. The allowed marketing fields are `utmSource`, `utmMedium`, `utmCampaign`, `utmContent`, `utmTerm`, `gclid`, `fbclid` and `partnerCode`. Page paths must be local. The referrer is an origin without credentials, path or query.
3. Accept up to five JPEG, PNG or WebP photos. Each compressed file is limited to 2 MiB. Verify actual media type and decoded dimensions, reject animated input and re-encode without original names, embedded metadata or coordinates. Pixel content still requires a human privacy check before any later publication.
4. Store the validated payload and photos in one synchronous SQLite transaction before calling CRM. An exact retry reuses the existing row. Conflicting details under the same reference return 409. A failed local write must never lead to the thank-you screen.
5. Send the server-side intake request with `source=WEBSITE` for estimates and booking requests or `source=REFERRAL` for partner applications, stable `externalRef`, original receipt time and an idempotency header. The response must include a valid job receipt. Persist that receipt before uploading photos using a second stable idempotency header. A photo retry resumes from this checkpoint.
6. HTTP 201 or 200 means delivery succeeded. HTTP 202 means a request is saved for retry. The browser receives no internal identifier, upstream error, contact record or credential. A request never implies a confirmed visit.

## Operation after separate authorization

Activation requires the C2 photo and C3 attribution contracts in CRM. The current website retains requests on validation or transport errors. Do not enable live delivery against a receiver that lacks these fields. No external service or alert destination has been configured by this PR.

| Variable | Use |
| --- | --- |
| `LEAD_MODE` | Leave empty for off. Use demo only on loopback. The authorized operational value is enabled. |
| `LEAD_PUBLIC_ORIGIN` | Exact public HTTPS origin, without a trailing slash |
| `LEAD_TRUST_PROXY` | Only enable behind a private reverse proxy that overwrites X-Real-IP and blocks direct traffic |
| `LEAD_DATA_DIR` | Absolute, private, owner-only data directory outside the checkout and document root |
| `CRM_BASE_URL` | Approved HTTPS origin of the CRM |
| `CRM_SITE_TOKEN` | Server-only credential provided by the operator |
| `LEAD_ALERT_URL` | HTTPS origin plus exactly `/notice` (e.g. `https://alerts.example.invalid/notice`). No credentials, parameters or redirects. |
| `LEAD_ALERT_SIGNING_KEY` | Dedicated server secret shared only with the notification receiver. Use 32 random bytes encoded as unpadded base64url. |

The application and a separate `pnpm leads:process --watch` process need the same local persistent directory and user. A single pass uses `pnpm leads:process`. Avoid shared network filesystems for WAL. Protect the volume and backups at rest. No cleanup or database reset is included. Retention and access must be decided before collecting real submissions.

A worker checks for delayed requests and retries outstanding jobs. The first retry is due after 15 seconds. The delay doubles to a maximum of 15 minutes. Delivery leases expire after a minute if an instance stops. At 15 minutes a pending row is eligible for a separate notification. The receiver gets the event name and delay threshold, with an opaque deduplication reference in the header. The alert contains no client, message or photo. A failed notification becomes eligible again after one minute. Worker interruption, backlogs or a receiver outage can delay notification.

### Signed delayed delivery notices

Deploy a compatible receiver and configure both sides privately before enabling intake. The website and worker require the same server configuration. Keep delivery off during the transition. Use a separate key for each environment and keep it separate from CRM, site refresh and mail credentials. Never put secrets in an address, the browser, a build argument or a log. Disable logging of request and response headers and bodies on this route.

The receiver accepts a POST to `/notice` over HTTPS. Validate the current Unix time in seconds from `X-Notice-Timestamp` within five minutes. Check `X-Notice-Signature` using HMAC-SHA256 with the decoded shared key and a constant-time comparison. Its lowercase hexadecimal value authenticates the following six fields in order, separated by one LF byte, without a trailing newline.

1. `v1`
2. `POST`
3. `/notice`
4. Timestamp header
5. `Idempotency-Key` header (random v4 UUID followed by `-delay`)
6. Exact JSON body bytes

Accept only the delayed event with a 15-minute threshold. Store a digest of the idempotency key durably, suppress duplicates across restarts and return HTTP 204 only after the mail service accepts the notice or a previous acceptance is confirmed. Include `X-Notice-Receipt` with a lowercase hexadecimal HMAC-SHA256 over `v1`, `accepted` and the current request signature separated by LF bytes, using the same key. No trailing LF. An incomplete receipt stays eligible for retry while the lead is pending. Mail service acceptance does not guarantee inbox delivery.

Before launch, verify the alert receiver, idempotent intake and photo storage together in an approved test environment. Verify recovery with the CRM temporarily unavailable using a mock. Never copy queue files, raw requests or sensitive logs into this repository.
