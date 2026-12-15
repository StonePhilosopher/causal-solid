# Storage and timing measurements

**15 December 2026 · [Benchmark source at 10a64d5](https://github.com/Syntaxswine/causal-solid/blob/10a64d5a435a01468eba1580b0daf74166c025e9/experiments/layouts/benchmark.mjs)**

Node.js v24.15.0 on Windows x64. One fresh Node process per row. One full warm-up with strict replay, followed by five measured runs with explicit collection before each. Each workload used eight steps. Timings exclude rendering and serialization. Lower is better within a column and workload. Small timing differences may be noise.

- **Saved** is the full serialized size in bytes. **Buffers** counts typed storage for paired fields, indexes and history pages. Metadata and JS object overhead are excluded from the buffer count.
- **Peak** is process high-water RSS in MiB through the timed work, including the runtime, warm-up, hash verification, query allocation, replay and dense scratch space. It is sensitive to garbage collection. It does not measure just the stored model.
- **Step** is median full construction and update time divided by eight. **Replay** is median recorded-delta replay with hash and field checks, without regenerating the rule decisions. Both use milliseconds.
- **Read** is median time in nanoseconds for a current paired amount lookup, amortized over 256 passes per run. **Why** is median and 95th percentile full solid query latency in microseconds, four passes per run, with fresh per-query caches.
- Each layout visits the same sites, `(17 + 7321 × i) mod N` for `i` from zero through `min(N,128) − 1`, where `N` is the number of sites. The warm-up compares full answer digests for both phases and every step commitment across layouts. [Raw data](measurements.json) include those digests and unrounded run timings.

## Modular predicate

| Side | Layout | Saved B | Buffers B | Peak MiB | Step ms | Replay ms | Read ns | Why µs | p95 µs |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | flat | 7118 | 2624 | 54.4 | 0.047 | 0.142 | 46.0 | 132.1 | 319.5 |
| 4 | shared | 7610 | 3032 | 53.9 | 0.052 | 0.191 | 42.3 | 137.8 | 350.5 |
| 4 | hilbert | 7741 | 3160 | 54.1 | 0.063 | 0.210 | 67.3 | 137.8 | 343.5 |
| 64 | flat | 676298 | 671744 | 86.8 | 1.481 | 3.271 | 31.2 | 287.9 | 517.2 |
| 64 | shared | 49166 | 44528 | 86.3 | 1.385 | 6.666 | 32.4 | 281.8 | 508.7 |
| 64 | hilbert | 81935 | 77296 | 87.9 | 2.112 | 5.385 | 61.7 | 293.3 | 526.5 |
| 256 | flat | 10752465 | 10747904 | 151.3 | 14.481 | 51.402 | 31.8 | 320.0 | 540.5 |
| 256 | shared | 540693 | 536048 | 146.3 | 17.107 | 65.929 | 29.9 | 316.4 | 547.1 |
| 256 | hilbert | 1064982 | 1060336 | 151.0 | 21.070 | 67.154 | 71.0 | 331.9 | 567.0 |
| 512 | flat | 42996209 | 42991616 | 307.6 | 68.880 | 246.979 | 42.8 | 333.8 | 661.5 |
| 512 | shared | 2113581 | 2108912 | 266.3 | 72.939 | 297.000 | 47.3 | 318.7 | 623.3 |
| 512 | hilbert | 4210736 | 4206064 | 205.3 | 97.372 | 309.805 | 110.3 | 341.3 | 672.6 |

## Broad patches

| Side | Layout | Saved B | Buffers B | Peak MiB | Step ms | Replay ms | Read ns | Why µs | p95 µs |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | flat | 7117 | 2624 | 54.2 | 0.045 | 0.127 | 47.7 | 135.0 | 293.7 |
| 4 | shared | 7609 | 3032 | 54.7 | 0.053 | 0.163 | 51.4 | 135.9 | 320.0 |
| 4 | hilbert | 7740 | 3160 | 54.0 | 0.070 | 0.180 | 66.7 | 139.9 | 330.9 |
| 64 | flat | 676297 | 671744 | 58.4 | 0.538 | 3.088 | 31.2 | 16.0 | 33.5 |
| 64 | shared | 42607 | 37976 | 58.5 | 0.658 | 5.215 | 34.5 | 16.3 | 35.4 |
| 64 | hilbert | 23893 | 19264 | 62.2 | 1.092 | 5.249 | 53.1 | 16.0 | 39.4 |
| 256 | flat | 10752464 | 10747904 | 91.5 | 8.231 | 48.477 | 33.7 | 16.5 | 30.7 |
| 256 | shared | 534134 | 529496 | 90.2 | 10.988 | 66.728 | 35.0 | 15.4 | 37.4 |
| 256 | hilbert | 77469 | 72832 | 95.2 | 14.715 | 64.660 | 67.7 | 16.4 | 33.5 |
| 512 | flat | 42996208 | 42991616 | 234.3 | 32.332 | 198.900 | 29.0 | 19.9 | 50.1 |
| 512 | shared | 2107022 | 2102360 | 201.3 | 39.010 | 248.256 | 36.1 | 19.1 | 40.7 |
| 512 | hilbert | 150357 | 145696 | 195.2 | 57.342 | 263.808 | 62.3 | 20.4 | 45.9 |
