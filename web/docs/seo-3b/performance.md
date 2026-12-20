# Consent and mobile performance

All ten local pages stayed within the median budgets with the website measurement code active. Each page loaded the four local counter fixtures on every measured visit. All ten had lower median LCP than the private A1 replay.

The first LCP column is the earlier A13 run with analytics disabled. Small differences across builds and runs are expected. The second LCP column, CLS, lab INP and initial JS size come from the consented run. Times are in milliseconds. Script sizes are gzip bytes and include the test scripts.

| Page | A13 LCP | Consented LCP | CLS | Lab INP | JS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Home | 1389 | 1433 | 0.00000 | 152 | 20010 |
| Denver | 1150 | 956 | 0.00000 | 128 | 20010 |
| Centennial | 1457 | 1328 | 0.00000 | 144 | 20010 |
| Garbage disposal | 943 | 946 | 0.00000 | 112 | 20010 |
| Faucet | 931 | 1277 | 0.00000 | 88 | 20010 |
| Drywall | 927 | 949 | 0.00000 | 120 | 20010 |
| TV mounting | 1260 | 1233 | 0.00000 | 160 | 20010 |
| Towel bar article | 773 | 925 | 0.00079 | 88 | 20010 |
| Gallery | 1252 | 1121 | 0.00000 | 112 | 20010 |
| Contact | 776 | 794 | 0.00000 | 112 | 20010 |

## Menu and focus changes

The first consented run failed the interaction gate on Denver at 256 ms. An intermediate version failed on Denver at 232 ms and drywall at 216 ms. We retained the same interaction sequence and thresholds, isolated the mobile menu repaint, retained the section layout and restored focus before closing a disclosure. The table records the final complete run. On Centennial one of the three visits reached 232 ms. These are noisy lab samples, so watch field responsiveness separately.

## What the measurements include

Of 30 mobile navigations, 0 exceeded the 2,000 ms LCP limit and 0 exceeded 0.05 CLS. Of 30 separate interaction visits, 1 exceeded 200 ms. Each page has three independent navigation samples and three interaction samples. The per-page gate uses medians and the largest script payload.

The browser had an explicit simulated consent choice. Google Tag Manager and the shared GA4 and Ads loader used the interactive phase. Pixel and Clarity loaded during idle time after the load event. The isolated test adapter verified the four script queues with local substitutes. Real library transfer, tag container settings, vendor connections, field INP and production cache behavior remain unverified. No real identifiers or customer data were used.

[Test method](../a13/README.md#consented-run) · [Numeric results](counters.json) · [Release report](seo-parity.html)
