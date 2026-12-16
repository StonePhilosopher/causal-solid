# Recording, replay and query measurements

**Causal Solid · 15 December 2026** · [Main experiment](README.md)

## Control for the cost of preparing hash inputs

The original stores turn the paired input field into a broth array with `Uint16Array.from(field, broth)`. The event store feeds the same values to SHA-256 from reusable row buffers. We tested how much faster the original stores could run with a simple indexed loop filling their broth array. This changes the conversion alone. Every method reproduced every batch header, including the input broth digest.

These are medians in **milliseconds per recorded step** on 512 × 512 planes. The final column divides the direct-loop adaptive time by the event time. Five timed rounds placed each implementation in each position once after warm-up. This control is a separate run. Compare times within its table.

| Pattern | Original adaptive | Direct flat | Direct grid | Direct adaptive | Events | Speedup over direct adaptive |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| mixed | 57.78 | 16.01 | 25.43 | 39.09 | 16.63 | 2.35× |
| blocks | 49.84 | 23.73 | 31.98 | 32.49 | 8.44 | 3.85× |
| modular | 101.46 | 51.36 | 60.62 | 83.59 | 64.60 | 1.29× |

On broad patches the conversion change alone saved 17.35 ms per step in the adaptive store. Shared events still took 8.44 ms against 32.49 ms. For mixed regrowth the direct flat log and event store were close in time. On the fine-grained pattern the direct flat log won. These comparisons give a more demanding baseline for the new representation.

[Control observations](hash-control.json) · [Control source at dd731c8](https://github.com/Syntaxswine/causal-solid/tree/dd731c804a82c0979e680edf39f0f5b35cc3f5a4/experiments/shared-events)

## Main comparison

The [benchmark](benchmark.mjs) ran on Node.js v24.15.0, Windows x64. Each case first checks correctness and warms all methods. Four measured rounds put each method in each timing position once, with explicit garbage collection before each trial. Each recording window spans 32 traces at side 4, four at 64, and one at 256 and 512. Broad patches and fine-grained runs use eight steps. Mixed runs nine.

- **Flat** records one dense row per site and step. **Grid** interns each local row with its previous history ID on a dense grid. **Adaptive** uses the previous Hilbert representation with adaptive numerical steps. **Events** uses the same numerical selection and Hilbert field as Adaptive, plus the new event dictionary, application mapping and streaming hash implementation.
- **Step** is the median time per step, including initialization, numerical work, canonical hashing and history publication. **Replay** is the median time for a complete recorded-delta replay including integrity checks. Strict rule regeneration and disk I/O are outside the timing windows.
- **Why** covers one full solid-phase query at each sampled address per trial. Each case uses up to 128 sites in a fixed sequence. The two query columns give the median and 95th percentile in microseconds. Warm-up also compares both phases' full answers against the flat log.
- **Saved** measures a local V8 serialization at warm-up including metadata. **Buffers** counts typed arrays for the final paired field, indexes and all history pages. These counts exclude temporary work space and JavaScript object overhead. Serialized byte counts can vary with runtime encoding. Only trusted local files should be loaded.

The timings compare complete implementations. They combine changes in history indexing, row reuse, and hashing. They cannot assign a separate speedup to each change. Small differences may be timing noise.

[Raw measurements, counts and commitments](measurements.json) · [Timed source at 988a70d](https://github.com/Syntaxswine/causal-solid/tree/988a70d5684c35842aa4518224d6afef0e30521a/experiments/shared-events)

## Mixed regrowth

| Side | Store | Saved B | Buffers B | Step ms | Replay ms | Why µs | Why p95 µs |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | Flat | 8,609 | 2,944 | 0.013 | 0.108 | 26.4 | 63.3 |
| 4 | Grid | 6,310 | 560 | 0.017 | 0.144 | 26.5 | 74.3 |
| 4 | Adaptive | 6,320 | 568 | 0.021 | 0.157 | 26.5 | 66.7 |
| 4 | Events | 7,031 | 364 | 0.031 | 0.193 | 27.6 | 73.5 |
| 64 | Flat | 759,341 | 753,664 | 0.486 | 3.05 | 24.4 | 43.9 |
| 64 | Grid | 38,955 | 33,200 | 0.609 | 6.77 | 24.8 | 38.9 |
| 64 | Adaptive | 38,962 | 33,208 | 0.839 | 6.71 | 26.5 | 42.0 |
| 64 | Events | 7,332 | 664 | 0.371 | 6.49 | 27.0 | 40.7 |
| 256 | Flat | 12,064,301 | 12,058,624 | 7.71 | 55.10 | 30.6 | 65.4 |
| 256 | Grid | 530,475 | 524,720 | 10.07 | 70.58 | 26.9 | 55.9 |
| 256 | Adaptive | 530,482 | 524,728 | 13.26 | 73.25 | 25.2 | 63.6 |
| 256 | Events | 8,297 | 1,624 | 4.76 | 72.70 | 27.4 | 62.2 |
| 512 | Flat | 48,240,182 | 48,234,496 | 32.49 | 226.74 | 27.9 | 63.3 |
| 512 | Grid | 2,103,339 | 2,097,584 | 39.40 | 281.16 | 25.9 | 66.7 |
| 512 | Adaptive | 2,103,347 | 2,097,592 | 55.73 | 287.33 | 27.2 | 68.9 |
| 512 | Events | 9,577 | 2,904 | 15.59 | 286.12 | 27.2 | 66.6 |

## Broad patches

| Side | Store | Saved B | Buffers B | Step ms | Replay ms | Why µs | Why p95 µs |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | Flat | 7,730 | 2,624 | 0.024 | 0.095 | 274.9 | 527.4 |
| 4 | Grid | 8,222 | 3,032 | 0.027 | 0.188 | 237.0 | 512.3 |
| 4 | Adaptive | 8,353 | 3,160 | 0.031 | 0.269 | 267.1 | 511.8 |
| 4 | Events | 8,850 | 2,832 | 0.060 | 0.193 | 242.3 | 566.6 |
| 64 | Flat | 676,861 | 671,744 | 0.688 | 3.11 | 25.3 | 72.2 |
| 64 | Grid | 43,171 | 37,976 | 0.979 | 8.30 | 27.0 | 77.8 |
| 64 | Adaptive | 24,457 | 19,264 | 1.20 | 9.79 | 48.2 | 73.7 |
| 64 | Events | 10,294 | 4,272 | 0.752 | 9.49 | 50.8 | 81.5 |
| 256 | Flat | 10,753,021 | 10,747,904 | 8.48 | 50.68 | 27.2 | 66.1 |
| 256 | Grid | 534,691 | 529,496 | 13.39 | 64.50 | 26.7 | 72.4 |
| 256 | Adaptive | 78,026 | 72,832 | 13.31 | 66.43 | 26.2 | 70.4 |
| 256 | Events | 17,982 | 11,952 | 3.74 | 67.89 | 27.7 | 74.7 |
| 512 | Flat | 42,996,741 | 42,991,616 | 36.93 | 202.74 | 27.7 | 73.0 |
| 512 | Grid | 2,107,555 | 2,102,360 | 49.34 | 253.93 | 25.6 | 63.9 |
| 512 | Adaptive | 150,890 | 145,696 | 46.82 | 267.88 | 26.5 | 70.2 |
| 512 | Events | 28,222 | 22,192 | 8.43 | 285.74 | 27.7 | 72.4 |

## Fine-grained predicate

| Side | Store | Saved B | Buffers B | Step ms | Replay ms | Why µs | Why p95 µs |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 4 | Flat | 7,731 | 2,624 | 0.023 | 0.105 | 237.6 | 523.3 |
| 4 | Grid | 8,223 | 3,032 | 0.022 | 0.175 | 192.3 | 460.8 |
| 4 | Adaptive | 8,354 | 3,160 | 0.032 | 0.247 | 295.9 | 522.7 |
| 4 | Events | 8,851 | 2,832 | 0.059 | 0.208 | 274.8 | 614.8 |
| 64 | Flat | 676,862 | 671,744 | 1.29 | 3.39 | 386.2 | 830.7 |
| 64 | Grid | 49,730 | 44,528 | 1.77 | 8.42 | 383.4 | 926.3 |
| 64 | Adaptive | 82,499 | 77,296 | 1.54 | 9.01 | 401.2 | 925.8 |
| 64 | Events | 53,003 | 46,968 | 1.43 | 8.76 | 398.4 | 936.3 |
| 256 | Flat | 10,753,022 | 10,747,904 | 19.06 | 56.91 | 412.5 | 884.5 |
| 256 | Grid | 541,250 | 536,048 | 23.56 | 72.53 | 409.8 | 998.4 |
| 256 | Adaptive | 1,065,539 | 1,060,336 | 27.65 | 72.84 | 424.0 | 946.3 |
| 256 | Events | 560,275 | 554,232 | 20.70 | 76.33 | 422.7 | 996.9 |
| 512 | Flat | 42,996,742 | 42,991,616 | 71.33 | 238.63 | 420.6 | 908.4 |
| 512 | Grid | 2,114,114 | 2,108,912 | 81.87 | 296.96 | 388.5 | 824.0 |
| 512 | Adaptive | 4,211,269 | 4,206,064 | 92.54 | 312.67 | 422.6 | 910.3 |
| 512 | Events | 2,154,132 | 2,148,088 | 63.48 | 317.50 | 410.3 | 970.5 |
