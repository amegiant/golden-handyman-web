# Usability review

## Commercial locations on the current home page

The original 14 location marks, heading, introduction and non-affiliation
statement are in the initial HTML. The row shows three marks at 390 px
and eight at 1440 px. A single item advances after a three-second pause.
Hovering pauses rotation and restores the source color. Focus on the list,
swiping or choosing an arrow stops automatic rotation until the visitor
restarts it. Reduced motion starts paused and disables slide transitions.
Without scripts the same row scrolls natively.

| View | First position | After advancing |
| --- | --- | --- |
| 390 px | [Mobile](commercial/commercial-390.png) | [Mobile](commercial/commercial-alt-390.png) |
| 1440 px | [Desktop](commercial/commercial-1440.png) | [Desktop](commercial/commercial-alt-1440.png) |

Run `pnpm exec playwright test e2e/commercial.spec.ts` after the build.
It checks the complete cycle, keyboard and pointer control, motion
preferences, the original order, image loading and the no-script version.

## Historical A8 screenshots

Compare the local A7 baseline with the A8 build. The images are captured without external resources or live integrations. The homepage reflects the privacy-safe substitute described in the A5 notes.

| Page | Width | Before | After |
| --- | --- | --- | --- |
| Home | 390 px | [Top](before/home-390.jpg) · [Full](before/home-390-full.jpg) | [Top](after/home-390.jpg) · [Full](after/home-390-full.jpg) |
| Home | 1440 px | [Top](before/home-1440.jpg) · [Full](before/home-1440-full.jpg) | [Top](after/home-1440.jpg) · [Full](after/home-1440-full.jpg) |
| Garbage disposal installation | 390 px | [Top](before/service-390.jpg) · [Full](before/service-390-full.jpg) | [Top](after/service-390.jpg) · [Full](after/service-390-full.jpg) |
| Garbage disposal installation | 1440 px | [Top](before/service-1440.jpg) · [Full](before/service-1440-full.jpg) | [Top](after/service-1440.jpg) · [Full](after/service-1440-full.jpg) |
| Denver | 390 px | [Top](before/city-390.jpg) · [Full](before/city-390-full.jpg) | [Top](after/city-390.jpg) · [Full](after/city-390-full.jpg) |
| Denver | 1440 px | [Top](before/city-1440.jpg) · [Full](before/city-1440-full.jpg) | [Top](after/city-1440.jpg) · [Full](after/city-1440-full.jpg) |

## Behavior

On mobile the phone and SMS links occupy the lower contact bar. On desktop they are part of the sticky header. Keyboard focus and anchored content use scroll padding. At the end of the document the bar sits below the footer.

Home reviews appear between the service shortcuts and project cards. CSS changes the visual order while preserving the source document's H2 and H3 sequence. The browser can use the visual reading order where supported. The source quotes stay anonymous. A verified rating and count appear together only when the server receives a valid public aggregate. The reviews adapter is disabled by default. It expects the C5 response with numeric `rating` and `count` fields and requests daily revalidation. It discards individual account data.

The commercial logos share a scrollable grayscale row. The original non-affiliation statement remains. The gallery and project rows use scroll snapping on small screens. Project photos fill their frames. The existing illustrations retain their original proportions.

The estimate form requires an email address and accepts an optional phone, reply preference, ZIP code, project details, optional name and up to five images. The photo picker works locally with JavaScript. It re-encodes JPEG, PNG or WebP input as JPEG, limits the long edge to 1,600 pixels, removes original names and metadata, and rejects invalid input. The browser checks are for usability. A server must independently validate every file.

A8 keeps submission disabled. A9 supplies the intake and queue. The second request path is conditional on an approved labor price and real availability. The component is covered by synthetic examples. A10 supplies the price, time selection and conflict checks. No credentials, real quotes, appointment slots or customer data are needed to test the empty state.

## Local checks

Run `pnpm test`, `pnpm build`, `pnpm e2e` and `pnpm screenshots`. The usability tests cover scrolling, footer clearance, layout order, keyboard scrolling, phone and SMS links, photo preparation, file limits and the disabled integration path. The all-page check preserves the heading list and removes repeated confirmation disclaimers around the form.

Run `pnpm seo:parity` against the local server with the private A1 inventory. The original [A7 media differences](../a7/README.md) still prevent a clean result. Do not use the absence of new regressions as launch approval.
