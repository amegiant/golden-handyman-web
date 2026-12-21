# Preferred visit windows

A time request is a lead. Only a confirmed visit on the schedule occupies time. The service page retains its estimate form even if the pricing feed or the schedule is empty or unavailable.

## Public fields

The server reads the restricted public price and availability feeds only when delivery and public reads are enabled. Leave these switches off for local checks. The browser receives just the matching page path, starting labor price in cents and selectable windows. The service and directory HTML can be regenerated every five minutes. A browser refreshes the service offer from the same origin. The directory lists only local service pages with a price and a free window.

| Server request | Expected data |
| --- | --- |
| `GET /api/v1/site/prices` | `items` with a canonical local service `path`, positive integer `laborCents` and explicit `visible: true` |
| `GET /api/v1/site/availability?days=14` | `startDate`, `days`, `policy` with integer `opensAt`, `closesAt`, `windowMinutes` and `weekdays`, plus `busy` intervals with UTC `start` and `end` |
| `POST /api/v1/leads/intake` | Standard lead fields plus email, optional phone, service address and a `booking` object with `path`, `laborCents`, UTC `start` and `end` |

A missing flag, duplicate price, malformed interval or calendar for a different local date disables the corresponding offer. All time calculations use America/Denver. Durations come from the current policy. Half-open intervals allow exact adjacent boundaries.

## Rechecks and retry

The service page includes the approved starting price and its matching JSON-LD Offer in the HTML. A cached page contains no appointment times. The picker requests current availability from the CRM through `GET /api/booking`. Prices can be reused for this read. The submission handler always checks both feeds again, including when the customer left a tab open.

1. Require email, address, ZIP and both endpoints of the requested window. Check the server-side price and availability again without using the website cache. Never trust the browser price.
2. A changed price or unavailable window prompts a new choice. Keep contact details in the open form. The browser receives no schedule entries or customer information.
3. CRM must independently recheck the window during intake. A definitive `invalid_window` rejection on the first attempt is recorded as a conflict. It cannot be delivered by a later worker. Ask the customer to select another window under a new reference.
4. A transport failure after the preflight check leaves the lead in the durable queue. If the window is unavailable when delivery resumes, keep the original reference and ask the team to arrange another time. The CRM must deduplicate before rechecking an existing receipt.
5. A request never reserves a slot or confirms the starting price. Confirmation stays with CRM.

## Checks without external systems

Run from `web/`.

```sh
pnpm test src/server/availability.test.ts src/server/leads/http.test.ts
pnpm build
pnpm exec playwright test e2e/booking.spec.ts
```

All samples are synthetic. Playwright substitutes a price, two windows and a conflict in the test browser. The ordinary build has no fixture prices. Confirm the C1, C3 and C5 contracts in an approved integration environment before any real enablement.
