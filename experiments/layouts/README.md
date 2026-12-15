# One surface, different histories

**Causal Solid · Representation comparison · 15 December 2026**

Four patches can share their present geometry while retaining different pasts. We store the surface and its local broth together under one spatial index. A second index locates the causal record for each address. Each index can split and merge independently.

**Recommendation.** Keep the dense grid with shared history as the working default for the fine-grained rule. Keep the simple flat log as a reference and a fast option for small runs. The Hilbert tree earned its space savings on coherent patches. Choosing a production layout still depends on the mix of workloads and on whether time or storage matters more.

## The test that decides whether a merge is safe

The [single-packet fixture](../regrowth/README.md) follows `A.1` in two runs. At step 5 both surfaces are empty. One never grew and the other dissolved. With a gap in the event record, the only supported answer is `unavailable`. At step 9 both surfaces hold the very same packet deposited on the same step. The layer and the packet answer different questions.

The `mixed` control repeats both paths on **one plane**. Each site starts with one packet. The control bypasses the arithmetic predicate and suppresses first growth in odd columns. Drives are +1, −1 and +1 on steps 1, 5 and 9 and zero elsewhere. Transport remains active. A difference of one yields zero demand.

| Step | Even columns | Odd columns | Field leaves, 16 × 16 | History leaves |
| --- | --- | --- | ---: | ---: |
| 0 | Dissolved | Dissolved | 1 | 1 |
| 1 | Grown | Held in solution | 256 | 256 |
| 5 | Erased | Never grown | 1 | 256 |
| 9 | Regrown | First growth | 1 | 256 |

At step 9 both columns have identical amounts and origin event 9. The edit chains are `9 → 5 → 1 → 0` and `9 → 0`. The record dictionary needs two templates for that step. The spatial index still needs to say which address takes which path. Merging on amount or latest date alone would lose this distinction.

## Measurements at 512 × 512

Each row covers the same eight steps of its workload. Saved bytes include both fields, all event records, the membership index, input recipe and verification metadata. Update is the median time per step, including initialization amortized across eight steps. Replay is for the whole trace. Query timings cover the full solid `why()` answer.

| Pattern | Layout | Saved bytes | Update ms | Replay ms | Query median µs | Query p95 µs |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Modular | Flat log | 42,996,209 | 68.9 | 247.0 | 333.8 | 661.5 |
| Modular | Shared grid | 2,113,581 | 72.9 | 297.0 | 318.7 | 623.3 |
| Modular | Hilbert tree | 4,210,736 | 97.4 | 309.8 | 341.3 | 672.6 |
| Broad patches | Flat log | 42,996,208 | 32.3 | 198.9 | 19.9 | 50.1 |
| Broad patches | Shared grid | 2,107,022 | 39.0 | 248.3 | 19.1 | 40.7 |
| Broad patches | Hilbert tree | 150,357 | 57.3 | 263.8 | 20.4 | 45.9 |

- **Modular.** The shared grid used about one twentieth of the flat log's saved bytes. The tree needed a separate leaf for every site in both final indexes. It cost about twice as much space as the shared grid.
- **Broad patches.** The tree used about one fourteenth of the shared grid's saved bytes. The field partition went from 11,944 leaves at step 2 to one at step 4, then split and merged again. The final history index kept 17,560 leaves.
- **Cost of sharing.** Both 512 × 512 workloads favored the flat log for update and replay time. The modular graph stored 490 distinct records over eight steps, compared with 2,097,152 flat records. Grouping and decoding those records cost time.
- **Small cases.** At 4 × 4 the flat log was the smallest in both runs. At 64 × 64 the shared grid was smallest on the modular pattern and the Hilbert tree on broad patches.

[All 24 measurements](results.md) · [Raw observations and hashes](measurements.json) · [Exact code revision](https://github.com/Syntaxswine/causal-solid/tree/10a64d5a435a01468eba1580b0daf74166c025e9/experiments/layouts)

## What each layout stores

| Layout | Current state | Causal records |
| --- | --- | --- |
| `flat` | Dense paired amounts | Append one fixed-width record per site per step. The prior row at that address is the parent. |
| `shared` | Dense paired amounts and a dense grid of record IDs | Intern equal decisions, edge receipts and predecessor IDs within each batch. Each shared record links to its parent in the preceding batch. |
| `hilbert` | One linear quadtree for paired amounts and one for record IDs | Same shared graph. Each tree stores an ordered array of interval starts and values. The next start or root end determines area. |

A Hilbert interval denotes a square of unit patches. Its start is aligned to its area, a power of four. A leaf stores quantities per unit site. Multiplication by area recovers total stock. During packing four equally sized siblings with the same value become their parent. Any differing child keeps the necessary subdivisions. An address query finds the containing interval by binary search. A shared ID always resolves with the queried intrinsic coordinate and that coordinate's physical neighbors.

In this comparison all layouts evaluate the equations on the same full grid, then repack the resident state after each step. This isolates storage and reconstruction costs. The comparison cannot isolate the effect of Hilbert order alone from quadtree compression. The [follow-up experiment](../adaptive/README.md) evaluates reactions and transport directly on uniform patches.

## What gets replayed

The rule is invented. Sites use integer coordinates in a fixed specimen square, unit measures, a closed boundary and one neutral bookkeeping unit containing one Ca, one C and three O. The initial stock is four dissolved packets per site. The drive is +2 for the first four steps and −1 for the next four. The timestep and rate coefficient are one. There is no random input.

- The modular predicate is `(u + 2v) mod 4 = t mod 4`. Broad patches use the same predicate on `floor(u/w), floor(v/w)` with `w = side/4`. At side 4 the two predicates coincide.
- Evaluate compatibility and cap reactions from the same pre-state. Then use the [donor-limited half-difference rule](../interior-donor/README.md). Each row records the decision, signed reaction and signed requests and grants in the four physical directions. Check reciprocal receipts, donor stock, and exact Ca, C, O and charge balance before publication.
- The initial packet order is intrinsic address then ordinal. Growth takes the lowest IDs. Dissolution takes the newest layer, highest ID first. After all grants are fixed, assign packet labels in ascending destination order. The ledger stores the recipe and accepted movements. Queries reconstruct exact packet paths from these inputs, separately from the influences that constrained their supply.
- Batch SHA-256 commitments bind the canonical versioned input model, prior commitment, ordered decisions and transfers, and resulting paired fields. The compact encoding has its own hash namespace. Its digests can be compared across these three layouts. The original fixtures use their own encoding. We compare their decoded answers directly.
- Replay follows parent links backwards to recover each site record, then applies recorded deltas forward. It checks every post-state and the final live field. Strict verification also regenerates every rule decision. A missing predecessor or an altered receipt fails verification. The binary format uses local Node/V8 serialization and little-endian words. Use trusted data from a compatible runtime.

## Reproduce

Run in the repository root with Node.js v24.15.0. No package installation is needed.

```sh
node --test
node experiments/regrowth/fixture.mjs
node experiments/layouts/show.mjs mixed 4 hilbert
node experiments/layouts/show.mjs mixed 4 hilbert 0
node experiments/layouts/show.mjs mixed 4 hilbert 1
node experiments/layouts/benchmark.mjs
```

The display command takes a profile, side and layout. For sides through 16 it prints both planes after every step. A final row-major site index selects the two phase histories. The benchmark writes JSON to stdout and progress to stderr.

Verification included all original controls, the six interior-donor cases, regrowth, missing records, model-key permutations, reversed traversal, corruption checks, and every site in both phases on 8 × 8 planes. The largest runs checked full step commitments and a deterministic sample of queries. This bounded comparison establishes no geological validity, production throughput or long-term fairness of tied allocations.
