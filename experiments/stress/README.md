# When does key-directed subdivision pay for itself?

**Causal Solid · Connected-plane stress test · 18 December 2026**

On a 2,048 × 2,048 plane, two keys each grew material at exactly **2,097,152 locations** on the first pulse. The key arranged in broad patches needed four reaction decisions. The checkerboard needed 4,194,304. Across eight pulses, including packet tracking and history, adaptive subdivision took **38.8% less time** than the grid for the patches and **44.6% more time** for the checkerboard.

The number of matches alone is a poor way to choose an execution method. What matters here is how many regions can safely share a decision, and how much new detail transport leaves for the next pulse.

[Protocol](METHOD.md) · [Benchmark](benchmark.mjs) · [Solver](plane.mjs) · [Packet history](history.mjs) · [Tests](stress.test.mjs) · [Raw trials](measurements.json) · [Crossover repeats](crossover.json) · [Interactive report generator](viewer.mjs)

## Run it

From the repository root, use Node.js 24.15.0 on a little-endian host. There are no package dependencies. The viewer works offline.

```sh
node --test experiments/stress/stress.test.mjs
node --expose-gc experiments/stress/benchmark.mjs smoke
node experiments/stress/viewer.mjs > macro-stress.html
```

The full suite ran in about 163 seconds on the reporting machine. Verification repeats all workloads and checks the published work counts and commitments. Timing is machine-dependent and has no pass threshold.

```sh
node --expose-gc experiments/stress/benchmark.mjs verify
node --expose-gc experiments/stress/benchmark.mjs suite > my-run.json
node experiments/stress/viewer.mjs my-run.json > my-run.html
node --expose-gc experiments/stress/crossover.mjs > my-repeats.json
```

For one custom run supply a profile, side, pulse count, even repetition count and optional tile width. The following example uses 16 × 16 tiles.

```sh
node --expose-gc experiments/stress/benchmark.mjs blocks 512 8 4 16
```

## Results

One connected plane, two individually named packets per location, closed unit faces and simultaneous donor-limited transport. The adaptive lane shares reactions and skips contacts inside uniform squares. Both lanes keep explicit per-site quantities and the same evidence format. This is a scaled implementation of the [spatial key experiment](../spatial-key/README.md). The original 4 × 4 object implementation serves as an independent small-case check.

**All 31 configurations agreed.** One pass across the suite comprises 496 pulses and 170,622,976 address updates per lane. Both lanes matched on the commitment after every pulse, including each encounter outcome, every requested and granted amount, and packet identity, phase and birth order. Reversed traversal, conservation checks and replay passed. A separate verification run regenerated all 31 deterministic result records.

The tables give median milliseconds per pulse across four alternating trials per lane on an AMD Ryzen 7 5800X, Windows x64, Node.js 24.15.0. Full pulse includes computation, packet assignment, receipt copies and hashing. The final column is the change in time relative to the grid. Negative means adaptive took less time.

### Four million locations

| Key | Grid solve | Adaptive solve | Grid full | Adaptive full | Time change |
| --- | ---: | ---: | ---: | ---: | ---: |
| Moving diagonal band | 154.57 | 44.85 | 288.21 | 175.19 | −39.2% |
| Broad patches | 159.84 | 41.71 | 307.19 | 187.90 | −38.8% |
| Checkerboard | 237.97 | 421.08 | 413.47 | 597.77 | +44.6% |

The thin diagonal crossed patch boundaries throughout the plane. The solver inspected 974,624 unit contacts over eight pulses compared with 67,076,096 on the grid. Both moved 306,702 packets. On the checkerboard, both inspected all 67,076,096 contacts, moved 62,914,560 packets and retained 4,190,208 positive requests that received nothing.

### One million locations

| Key | Grid full | Adaptive full | Time change | Adaptive decisions over 8 pulses |
| --- | ---: | ---: | ---: | ---: |
| Uniform growth and dissolution | 82.45 | 47.78 | −42.0% | 8 |
| Moving point | 66.37 | 38.47 | −42.0% | 695 |
| Moving diagonal band | 64.02 | 42.11 | −34.2% | 99,188 |
| Broad patches | 69.51 | 45.71 | −34.2% | 48,980 |
| Checkerboard | 104.92 | 154.72 | +47.5% | 8,388,608 |
| Seeded random pixels | 132.27 | 189.85 | +43.5% | 8,278,991 |
| Range contains height but every target misses | 71.15 | 120.77 | +69.7% | 7,340,033 |

**An expensive absence.** First grow the whole surface to height one. Then offer alternating targets of zero and two. Every region's range contains one until it reaches individual locations. Seven pulses produce no further reaction or transfer. The physical surface remains one node throughout. A uniform present can still be expensive to inspect.

**The history cost persists.** On the moving point, 31 decisions suffice for the first pulse. The full eight-pulse run uses 695 decisions against 8,388,608 on the grid. Solving took 9.92 ms per pulse on the adaptive path. Recording took another 28.67 ms. On broad patches at 2,048², a 3.83× solver advantage became a 1.63× advantage with recording included.

### Where does the advantage change sides?

On the 256 × 256 plane, hold first-pulse growth at 32,768 locations. Vary tile width from 1 to 128. The first adaptive median below the grid median occurred at width 64. A separate [20-pair follow-up](crossover.mjs) retested the neighborhood of that change. Both sets of measurements are retained.

| Tile width | Grid full, ms | Adaptive full, ms | Pairs favoring adaptive | Median paired saving, ms |
| ---: | ---: | ---: | ---: | ---: |
| 16 | 4.37 | 5.02 | 3 / 20 | −0.38 |
| 32 | 4.03 | 4.65 | 13 / 20 | +0.15 |
| 64 | 4.10 | 3.98 | 18 / 20 | +0.63 |
| 128 | 3.87 | 3.17 | 19 / 20 | +1.07 |

Paired saving is grid time minus adaptive time within each pair. The two lane medians are computed independently. At 32 cells those summaries disagree about the winner. Timing shifts between runs are large enough to matter. Use this as a transition region. A universal width threshold would overstate the evidence.

### Retaining evidence under load

At 2,048² the adaptive solver and packet tracker reserve 193.3 MiB of fixed typed arrays compared with 168.0 MiB on the grid. Both retain another **36 MiB per pulse** in receipts, or 288 MiB across eight pulses. The highest sampled adaptive process size on the large checkerboard was 543.5 MiB. These are in-memory measurements. The experiment uses an uncompressed log and does not claim a storage reduction.

In the 256-pulse run on a 128 × 128 plane, the workload mixes moving points, bands, random keys, deposition, dissolution and blocked encounters. Both lanes reproduced 6,438,858 packet transfers and a final cover requiring 15,193 adaptive leaves. Full pulse medians were 1.59 ms on the grid and 2.24 ms with subdivision. The retained receipt payload grew to 36 MiB.

## What to test next

Try a bounded switch between adaptive and grid execution. Measure how quickly a trial plan is becoming fragmented and count the planning cost even when abandoning it. Compare that policy with always using either method on a held-out sequence that alternates coherent and fragmented keys. Require identical per-pulse commitments and count every switch. The result here suggests a reason to try the switch. It does not yet establish a winning policy.

These benchmarks use invented rules on a fixed two-dimensional plane, a single species and a constant signed drive within each pulse. They do not establish geological validity or a production representation.
