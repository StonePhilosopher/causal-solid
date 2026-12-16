# Can one calculation serve a whole patch?

**Causal Solid · Adaptive computation · 15 December 2026**

**Yes, when the current state and the inputs to the rule are uniform.** In the regrowth control, one reaction calculation deposited material at all 262,144 nodes on step 9. A query at one node still showed its first growth. The adjacent node showed regrowth after dissolution.

In the broad-patch run, 29,960 reaction evaluations replaced 2,097,152 across eight steps. The numerical step was **8.2× faster than the grid**. Keeping the full causal record took about the same time as the shared grid and used **93% less final buffer space**. The fine-grained rule favored the grid.

[Source at the timed revision](https://github.com/Syntaxswine/causal-solid/tree/6c4bb7a569f8fa8cccc75a04c5535c2041e3c365/experiments/adaptive) · [Raw observations and hashes](measurements.json) · [Previous storage comparison](../layouts/README.md)

## Broad patches at 512 × 512

| Method | Numerical ms per step | Recorded ms per step | Final buffers in bytes |
| --- | ---: | ---: | ---: |
| Dense grid with shared history | 14.81 | 44.27 | 2,102,360 |
| Hilbert tree with dense equations | 22.51 | 59.03 | 145,696 |
| Hilbert tree with adaptive equations | 1.80 | 44.34 | 145,696 |

The adaptive tree cut the recorded step time by **24.9%** against the same tree using dense equations. Against the shared grid, each method had the lower recorded time in three of six rounds. There is no clear time winner between those two here. Buffer counts include the final paired field, history index and all event pages. Temporary work space, metadata and runtime overhead are excluded.

**Follow the boundary.** The first step starts from one field leaf. The surface rule divides it into 16 squares. Twenty-four face comparisons cover 3,072 unit edges between squares. Of these, 1,536 request material. At the end of step 4 the field fits in one leaf again. Its history still needs 17,560 leaves.

| Step | Field leaves in | Reactions | Face comparisons | Edges requesting | Field leaves out | History leaves out |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 1 | 16 | 24 | 1,536 | 8,968 | 8,968 |
| 2 | 8,968 | 8,968 | 19,394 | 1,530 | 11,944 | 14,752 |
| 3 | 11,944 | 11,944 | 25,756 | 1,533 | 8,968 | 17,560 |
| 4 | 8,968 | 8,968 | 19,394 | 1,533 | 1 | 17,560 |
| 5 | 1 | 16 | 24 | 0 | 16 | 17,560 |
| 6 | 16 | 16 | 24 | 0 | 16 | 17,560 |
| 7 | 16 | 16 | 24 | 0 | 16 | 17,560 |
| 8 | 16 | 16 | 24 | 0 | 1 | 17,560 |

The other two patterns explain the limits. At 512 × 512, `modular` skipped zero reactions and used 4,206,064 buffer bytes against 2,108,912 for the grid. In `mixed`, history needed a separate leaf for every node even after the field collapsed to one. Final buffer sizes were nearly equal. The grid recorded both patterns faster.

## What makes a patch safe to share?

A field leaf certifies that **both amounts** agree at every site. The planner also needs proof that the rule will give one decision for that entire square. This is specific to the [invented keyed-plane rules](../layouts/README.md). No corner sampling or numerical tolerance is involved.

- In `blocks`, each of the 16 aligned tiles has a constant surface class. A field leaf crossing a tile boundary must split. A smaller aligned leaf lies inside one tile.
- In `modular`, each 2 × 2 square contains all four classes. A uniform starting broth still requires individual decisions.
- In `mixed`, the predicate is bypassed throughout. Alternating columns suppress growth on the first step. Later, supply is the only spatially varying input to the reaction. The last four steps can each use one reaction for the entire field.

The [planner](planner.mjs) takes the intersection of the rule partition and the current paired field. It evaluates one reaction per resulting square. Equal reacted stock inside that square implies zero internal demand. Across a shared face it recursively pairs touching segments, splitting the longer side as needed. Each segment needs one gradient calculation. A nonzero request still belongs to a particular **unit edge**, and every donor retains its own budget. All grants use the same post-reaction stocks and the [existing allocation rule](../interior-donor/README.md).

The [field update](field.mjs) applies the common reaction once, then follows the Hilbert addresses of sites with nonzero net transfers. Those paths split down to the affected sites. Equal siblings merge as the new field is written. A site sending and receiving equal amounts needs no numerical correction. Its two receipts remain in the ledger. Arrivals become available to spend on the next step.

The [store](../layouts/store.mjs) defaults to the original dense planner. `store.advance(false, 'adaptive')` opts in on a Hilbert store. When the rule requires singletons or the input consists entirely of singletons, the store takes the dense path. This guard proves when sharing is impossible for the current partition. It makes no prediction about the performance crossover for a nearly fragmented field.

## Two small checks

**One disturbance.** Put three dissolved units at (7, 7) on an otherwise empty 16 × 16 plane, with zero drive. Four splits along that site's path give **13 reaction patches**. Four neighbors each request one. Three receive one and the fourth retains a request with grant zero. The donor sits at the corner of four large quadrants, so the test includes interfaces between different resolutions. This is a constructed one-step input to the numerical routines.

**One decision, different pasts.** In the mixed run, even columns grew on step 1 and dissolved on step 5. At that point the odd columns had yet to grow. Step 9 deposits one unit everywhere in a single decision. The surface histories still read `9 → 5 → 1 → 0` and `9 → 0`. Each address keeps its own packet identity and parent links. The site's arithmetic predicate and any bypass are reconstructed from its address and the versioned model.

## Timing protocol

The [benchmark](benchmark.mjs) runs in one Node.js process on Windows x64. It uses three methods on identical inputs.

| Method | Numerical step | Recorded step |
| --- | --- | --- |
| Grid | Dense equations on a dense field | Shared grid history |
| Tree | Expand the Hilbert field, use dense equations, repack | Same shared history with field and history trees |
| Adaptive | Compute on Hilbert patches when possible, otherwise use the tree method | Same two trees and history format as Tree |

**Numerical** starts with the resident field and includes reactions, requests, grants, state updates, stock checks and weighted balances. Each step consumes the preceding output. The dense solver produces unit rows. The adaptive path can keep its decision list compact. This measures the combined effect of calculating fewer decisions, skipping interior edges and avoiding dense field conversion.

**Recorded** includes initialization, every numerical step, dense canonical encoding and hashes, grouping, and index updates. Timings exclude saving, replay, verification queries and display. These are separate measurements. Subtracting them would include the cost of initialization and representation changes.

Each case first verifies the results. Each method then gets a warm-up for each timing mode. The six timed rounds use every method order once and alternate which timing mode goes first. Each window starts after explicit garbage collection. A window covers 32 full traces at side 4, four at side 64 and one at sides 256 and 512. The benchmark checks the final numerical field or the recorded hash chain after each window. Each figure below is the median window time divided by the number of steps in that window. Small differences can be noise.

We discarded a preliminary timing run. In that version, passing both ordinary arrays and typed arrays through the same interval writer slowed subsequent dense packing. A direct before-and-after check on a uniform 512 × 512 field reproduced the slowdown. With both writers using `Uint32Array`, packing held near 3.3 ms on both sides of the check. All reported measurements come from the corrected revision.

## All twelve measurements

Reaction counts and skipped percentages cover complete traces. The two spatial predicates run eight steps. The mixed control runs nine. Times are milliseconds per step. The last three columns include the causal record.

| Pattern | Side | Reactions | Skipped | Grid ms | Tree ms | Adaptive ms | Grid + log ms | Tree + log ms | Adaptive + log ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| blocks | 4 | 128 | 0.00% | 0.0053 | 0.0061 | 0.0075 | 0.0184 | 0.0251 | 0.0242 |
| blocks | 64 | 3,350 | 89.78% | 0.254 | 0.477 | 0.251 | 0.763 | 1.04 | 0.925 |
| blocks | 256 | 14,690 | 97.20% | 3.70 | 5.56 | 1.10 | 10.93 | 15.27 | 11.44 |
| blocks | 512 | 29,960 | 98.57% | 14.81 | 22.51 | 1.80 | 44.27 | 59.03 | 44.34 |
| modular | 4 | 128 | 0.00% | 0.0081 | 0.0059 | 0.0056 | 0.0162 | 0.0219 | 0.0213 |
| modular | 64 | 32,768 | 0.00% | 0.907 | 0.920 | 0.991 | 1.30 | 1.65 | 1.67 |
| modular | 256 | 524,288 | 0.00% | 13.51 | 14.13 | 14.03 | 20.15 | 24.34 | 24.38 |
| modular | 512 | 2,097,152 | 0.00% | 48.26 | 54.31 | 54.58 | 75.64 | 93.23 | 92.36 |
| mixed | 4 | 84 | 41.67% | 0.0016 | 0.0031 | 0.0028 | 0.0147 | 0.0189 | 0.0184 |
| mixed | 64 | 20,484 | 44.43% | 0.181 | 0.290 | 0.167 | 0.629 | 0.852 | 0.797 |
| mixed | 256 | 327,684 | 44.44% | 2.32 | 4.08 | 2.36 | 9.26 | 13.78 | 12.76 |
| mixed | 512 | 1,310,724 | 44.44% | 9.61 | 17.36 | 9.55 | 38.07 | 55.70 | 51.33 |

## Verification and reproduction

Use Node.js v24.15.0 from the repository root. No packages are required.

```sh
node --test
node experiments/adaptive/verify.mjs blocks 512
node experiments/adaptive/verify.mjs modular 512
node experiments/adaptive/verify.mjs mixed 512
node --expose-gc experiments/adaptive/benchmark.mjs
```

The [verifier](verify.mjs) compares every step's paired field, decision and transfer rows, component and charge balance, and canonical commitments. It checks reverse traversal, the decoded Hilbert indexes and record pages, then replays every row with the original dense solver. The previous flat-log commitments and query digests provide an additional check for both eight-step patterns. Each final query sample covers both phases at up to 128 distinct addresses. At 8 × 8 the [tests](adaptive.test.mjs) compare both phases at **every** address after every step, including a mid-run restart.

Tests also force the patch code through the original four-site and interior-donor scenarios even when the normal guard would choose the dense solver. They exercise uneven faces, paired fields from a fixed seed, a denied grant, regrowth, and a net-zero relay. The comparison uses canonical hashes and decoded records. V8 can serialize the same numeric value in different ways, so file bytes alone would be an unreliable equality test.

These observations concern execution cost and equivalence for a fixed, closed, integer plane. They do not establish geological validity, a production representation, or the long-term fairness of the intrinsic edge tie rule.

## Next question

The [shared-event experiment](../shared-events/README.md) now tests this question on the fixed plane.

Can the ledger share work when it writes a uniform event across many sites with different parents? The current recorded path still expands fields and rows, hashes the full canonical sequence and rebuilds the history index. A useful next test would keep the records grouped through publication and require the same per-site answers and canonical commitments. The mixed regrowth case is a direct check against accidentally erasing an earlier event.
