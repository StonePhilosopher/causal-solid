# One parent, four histories

**Causal Solid · Reversible subdivision · 16 December 2026**

Can one live node do the next calculation while the past still resolves four locations?

**Yes, in this closed 2 × 2 test.** At step 4 there is one node and all four mineral units are dissolved. A query at A finds growth followed by dissolution. A query at B finds no prior growth. The parent grows all four units in one calculation. Even before another split, A reports regrowth and B reports first growth.

The strongest control was to disconnect **every archived record** after the merge. The live parent kept its one predecessor digest. It produced the same step-5 state and commitment with the archive disconnected. History queries returned `unavailable`. Reconnecting those records recovered all four answers without running the reaction again.

[Solver](plane.mjs) · [History reader](why.mjs) · [Permanent grid](reference.mjs) · [Tests](resolution.test.mjs) · [Saved specimen](specimen.json)

## Reproduce it

Run from the repository root with Node.js 24.15.0. No packages or server are required.

```sh
node experiments/resolution/demo.mjs
node --test experiments/resolution/resolution.test.mjs
node experiments/resolution/viewer.mjs > reversible-subdivision.html
```

Open the generated file and select steps 4, 5 and 6. Move early growth to another location or detach the old records. The [viewer](viewer.mjs) embeds results from four checked runs, including their disconnected controls.

## The seven states

Read the material edit chains from newest to oldest. Zero is the initial broth. Splitting and merging contribute records to the ownership history only.

| Step | Operation | Live nodes | Solid | Dissolved | A | B, C and D each |
| ---: | --- | ---: | ---: | ---: | --- | --- |
| 0 | Create P | 1 | 0 | 4 | 0 | 0 |
| 1 | Split P | 4 | 0 | 4 | 0 | 0 |
| 2 | Grow at A | 4 | 1 | 3 | 2 → 0 | 0 |
| 3 | Dissolve at A | 4 | 0 | 4 | 3 → 2 → 0 | 0 |
| 4 | Merge | 1 | 0 | 4 | 3 → 2 → 0 | 0 |
| 5 | Grow across P | 1 | 4 | 0 | 5 → 3 → 2 → 0 | 5 → 0 |
| 6 | Split again | 4 | 4 | 0 | 5 → 3 → 2 → 0 | 5 → 0 |

The [comparison](demo.mjs) checks each saved prefix against four permanently separate cells. Those cells maintain their own explicit packet paths forward in time and ignore topology changes. All 28 site and time pairs agreed on quantities, encounters, packet paths, edit chains, solid origins and growth classification. Reading the same 28 answers from the final saved specimen also recovered the owner and predecessor route at each time.

The step-5 reaction produced **one receipt for P** with a solid delta of +4. The permanent grid evaluated four reactions of +1. These are operation counts. This experiment measures neither runtime nor storage savings.

## What survives a merge

- **Location.** A and B occupy the top row, C and D the bottom. The fixed address of A is the same across `P@0 → A@1 → P@4 → A@6`. The suffix is the birth step of the live node. The Hilbert walk `A C D B` is one of 24 tested orders.
- **State.** A live node holds its birth step, area, fluid volume, two amounts, packet set and one history digest. Only four complete siblings with equal solid per area and dissolved stock per volume can merge. All other reaction inputs are constant. A partial exposure requires a split.
- **Material.** Each address owns one neutral unit of M, identified by its home bit in the packet set. Packet `A.1` stays at A through phase changes. At step 4 it is in solution with its most recent phase change at 3. No solid origin exists there. The shared growth sets the new solid origin to 5 everywhere.
- **History.** A split links to its parent. A merge stores a map from intrinsic child name to that child's birth and previous digest. A query carries the chosen address back through this map. It follows only that branch. A failed encounter advances the encounter pointer without changing the material path.

The rule is invented. Each step performs one structural operation or exposes a specified set of complete nodes to growth or dissolution. Only exposed nodes receive encounters. Demand equals area in unit steps. Sufficient source stock moves that amount between the solid and broth. The alternative is a recorded failed key with zero delta. There is no transport, mixing, boundary exchange or dependence of the rate on older events.

Every transition checks area 4, fluid volume 4, the four unique home packets, Ca 4, C 4, O 12 and charge 0 exactly. One neutral species makes charge balance trivial here.

## Controls that could have failed

| Change | Required and observed outcome |
| --- | --- |
| Attempt to merge just after step 2 | Rejected without changing the input |
| Move the early cycle from A to B | Same final physical values, different commitments, reversed growth classifications |
| Run all 16 prior growth subsets in all 24 orders | All 384 cases agree with their respective reference runs, including equal commitments across orders |
| Lose or corrupt the early growth record at A | A becomes `unavailable`, B remains answerable, full opening fails |
| Swap the A and B links in the merge | The published digest fails. Rehashing the forgery still fails full replay |
| Merge solid children, attempt growth again, dissolve, then repeat with B | The failed encounter preserves the old solid origin. Later queries recover both cycles |

A second check generated 64 histories of 24 operations each with seed `20261216`. It varied the exposure, direction, traversal and timing of structural changes. All 6,144 site answers matched the permanent grid at the time of the operation. All were also recoverable from the corresponding final saved specimen.

## Read the saved history

The final specimen includes the model, current live nodes and event records indexed by SHA-256. Each event commits to the previous state, command, predecessor links and any reaction receipts. The state digest covers the model, step and live nodes with their event digests. Canonical object keys make evaluation order irrelevant.

Use this example from the repository root in a Node module. `why` checks the supplied digest and the records it traverses. `open` independently replays the entire ledger and compares it with the saved state. Keep the trusted digest separate from the data being checked.

```js
import { readFileSync } from 'node:fs'
import { open } from './experiments/resolution/plane.mjs'
import { why } from './experiments/resolution/why.mjs'

const pin = '7931cfb4ce20c3ff10a8cba69544737c59ee62dbcca8ed6c1fa74afe48ed95c4'
const bytes = readFileSync('experiments/resolution/specimen.json')
const saved = JSON.parse(bytes)
for (const step of [4, 5, 6]) for (const site of 'AB') {
  const q = why(saved, site, pin, step)
  console.log(step, site, q.owner, q.surface, q.surface_to_substrate)
}
open(bytes, pin)
```

`node experiments/resolution/demo.mjs --json` regenerates the specimen. This experiment uses a small JSON ledger. It parses the file into memory and follows selected links. The [sparse reader](../sparse-replay/README.md) still assumes fixed addresses throughout its own file format.

## Boundary

The present can be coarser than the recorded past **when all information needed by the next reaction survives in the parent**. This result covers one exact split level, fixed spatial support, a uniform drive at the parent and immobile packets. It leaves arbitrary remeshing, loss of subcell variation, history-dependent reactions and geological validity open.

The next useful test is a single transfer across a coarse–fine boundary. Can two fine neighbors request stock from one coarse node without double-counting the shared face, losing the supplying packet's identity or changing the answer when the traversal reverses?
