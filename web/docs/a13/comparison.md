# Mobile results

The new build met the page budgets on **10 of 10** controls. Its median LCP was lower than the local WordPress snapshot on **10 of 10**.

Each time is in milliseconds. LCP and CLS use three Lighthouse mobile runs per page. Lab INP uses three separate mobile visits. JS is the largest initial script payload in gzip bytes. A positive saving means the new page painted sooner.

| Page | Snapshot LCP | New LCP | Saved | New CLS | Lab INP | JS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home | 2808 | 1389 | 1419 | 0 | 104 | 17435 |
| Denver | 2584 | 1150 | 1434 | 0.00003 | 152 | 17435 |
| Centennial | 2430 | 1457 | 973 | 0 | 160 | 17435 |
| Garbage disposal | 3919 | 943 | 2976 | 0 | 136 | 17435 |
| Faucet | 4491 | 931 | 3560 | 0 | 200 | 17435 |
| Drywall | 4841 | 927 | 3914 | 0 | 144 | 17435 |
| TV mounting | 3548 | 1260 | 2287 | 0 | 152 | 17435 |
| Towel bar article | 1666 | 773 | 892 | 0.00079 | 80 | 17435 |
| Gallery | 34291 | 1252 | 33039 | 0 | 144 | 17435 |
| Contact | 2168 | 776 | 1392 | 0.00019 | 144 | 17435 |

## Variation

Across all 30 new page loads, 0 individual LCP samples exceeded 2,000 ms and 0 individual CLS samples exceeded 0.05. Across 30 interaction visits, 3 individual INP samples exceeded 200 ms. The per-page gate uses medians for these three metrics. The slowest interaction visits were Denver (304 ms), faucet replacement (216 ms) and TV mounting (224 ms). Faucet replacement was at the 200 ms median limit. Recheck on physical devices and watch the field 75th percentile.

The gallery replay loads a roughly 6.5 MB background PNG from the saved WordPress stylesheet. Its unusually high LCP depends on that local rendering. The legacy image includes a reflection and is withheld from the public build. Some photos and external brand marks are also pending the A7 review. Timing differences include these changes in assets. Savings are calculated before rounding.

## Scope

Lighthouse 13.9.0 simulated mobile 4G. Both sites ran on loopback. The A1 replay disabled scripts, trackers, external resources and embedded widgets. The new site ran its own scripts with optional vendors off. These are controlled estimates of rendering time. Live network performance and field INP still require separate verification.

[Method and commands](./README.md) · [Paths and numeric trials](./results.json)
