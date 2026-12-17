# Where the next layer grows

**Causal Solid · Coupled reaction and transport · 16 December 2026**

Can one shared growth decision create a gradient that splits a patch and determines where the next layer grows?

**Yes, in this closed 4 × 4 fixture.** Four locations grow equally. Only K and L receive replacement mineral. They alone grow again. O and P meet the same surface condition and fail the complete key test because their broth is empty.

The decisive packet is `G.1`. It starts in solution at G, crosses to K after the first growth pulse and enters K's solid on the second pulse. K's first growth explains why the packet moved. That first layer contains `K.1` and `K.2`. It contains no material from G.

[Solver](plane.mjs) · [Cases](cases.mjs) · [History reader](why.mjs) · [Fine reference](reference.mjs) · [Tests](coupled.test.mjs) · [Saved specimen](specimen.json)

## Try it

Run from the repository root with Node.js 24.15.0. No packages or server are required.

```sh
node experiments/coupled/demo.mjs
node experiments/coupled/demo.mjs coupled K
node experiments/coupled/demo.mjs coupled O
node --test experiments/coupled/coupled.test.mjs
node experiments/coupled/viewer.mjs > coupled-growth.html
```

Open the generated [viewer](viewer.mjs). Choose pulse 2 and compare K with O. Keep that pulse selected and switch between **First drive off**, **Transport off** and **One donor**. The viewer shows six of the sixteen locations and lists all requested transfers in the plane.

## Hand calculation

Use the same [coarse–fine boundary](../coarse-fine/README.md). Only the 2 × 2 patch Q can react or change resolution. Its four locations K, L, O and P start with two dissolved packets each. G and H also have two each. The ten remaining locations have one each. There is no solid initially.

```text
Address       Initial broth
A B C D       1 1 1 1
E F G H       1 1 2 2
I J K L       1 1 2 2
M N O P       1 1 2 2
```

The invented key tests height, available inventory and signed drive. Height is solid units per unit area. A positive drive takes packets from broth, a negative drive releases the newest solid first. Both phases use one neutral species. Each pulse gives all of Q the same target height and drive.

| Moment | Solid at K L O P | Broth at K L O P | Broth at G H | Live owner of K |
| --- | --- | --- | --- | --- |
| Start | 0 0 0 0 | 2 2 2 2 | 2 2 | Q@0 |
| Pulse 1 after growth | 2 2 2 2 | 0 0 0 0 | 2 2 | Q@0 |
| Pulse 1 after transport and repartition | 2 2 2 2 | 1 1 0 0 | 1 1 | K@1 |
| Pulse 2 after growth and transport | 3 3 2 2 | 0 0 0 0 | 1 1 | K@1 |

1. **Grow at height zero with drive +2.** A single decision on Q deposits eight packets. Each location contributes its own two IDs. Before reaction all neighboring differences were at most one. A transport calculation on that starting field requests nothing.
2. **Move from the reacted field.** The G–K and H–L differences are now two. The integer half-difference rule requests one packet on each unit contact. G sends `G.1` to K and H sends `H.1` to L. No other edge requests material. The broth has become nonuniform, so Q splits.
3. **Grow at height two with drive +1.** All four predicates align. K and L each deposit the arriving packet. O and P record `inventory_sufficient: false`, `drive_permitted: not_evaluated`, `key_fit: false` and `stock_exhausted`. Their latest encounter advances to step 2. Their latest material edit and solid origin remain at step 1.
4. **Recheck both phases.** There is no further flux. The four broth counts agree again, but the heights differ. Merging would change the answer to a later height test.

The entire plane goes from 0 solid and 22 dissolved, to 8 and 14, to 10 and 12. Both operator boundaries check packet identity, area 16, volume 16, Ca 22, C 22, O 66 and charge 0 exactly. A single neutral species makes charge balance trivial here.

## What causes the second layer?

| Case | Pulse 1 | Pulse 2 | Final heights at K L O P |
| --- | --- | --- | --- |
| `coupled` | Grow, then receive from G and H | K and L grow | 3 3 2 2 |
| `noFirst` | Drive zero, no transfer requested | Surface mismatch everywhere | 0 0 0 0 |
| `noTransport` | Grow, transport disabled | Aligned and exhausted everywhere | 2 2 2 2 |
| `oneDonor` | H starts with one, only G supplies | Only K grows | 3 2 2 2 |

The [history query](why.mjs) reports the donor and receiver before and after reaction. At G the broth stayed at two. At K it fell from two to zero. Reading only the donor would miss the event that created demand. The surface edit chain at K is `2 → 1 → 0`. The material path of `G.1` carries a transfer at step 1 and a growth at step 2. These are different answers to different questions.

Two longer controls exercise the same order of operations.

- **Regrowth** (`cycle`). A negative pulse at height three dissolves `G.1` and `H.1`. The exposed solid at K again has origin 1 even though its latest edit is 3. Regrowth at step 4 restores the step-2 field with a different history.
- **Merge again** (`reunion`). Concentrated G supplies a newly emptied K. A quiet reaction pulse allows transport to empty K again and Q merges. One shared dissolution then releases packets across Q. `L.1` crosses to H in that same step. Material released by reaction is available to transport immediately. An incoming transfer must wait for the next reaction or transport batch.

## What the live state must remember

The operator order is `reaction-then-transport/v1`. First decide on each live reactive patch, then assign its phase changes by intrinsic address. Resolve all unit contacts from the same reacted state with the [existing allocation and movement functions](../coarse-fine/plane.mjs). Only then reconsider the partition. The fixture can do this because each pulse acts uniformly on an already uniform Q.

Current state holds the amount of each phase, packet membership and location, and the deposition step of each solid packet. Tied layers release the highest packet ID first. A negative control swaps the deposition times of `G.1` and `K.2` at K. The same quantities and packet membership now predict the wrong release. Full replay rejects that substitution. The present needs enough information to order the layers under this rule.

The full [comparison](demo.mjs) uses independent per-location decisions on a permanent grid with all 24 edges, the prior dense transport routine and original packet ledger. Both implementations use the same integer apportionment function. Tests compare both phase histories, surface checks, material origins, owner lifetimes, packet positions, influence records and unit transfers.

- All 1,536 combinations of six cases, eight placements, four storage orders, four traversal orders and both contact directions preserved the commitments for their case.
- With seed `20261216`, 128 more fields ran four signed pulses each. All 8,192 post-step site comparisons agreed in both phases. Reading each earlier step from the final saved state reproduced the answers.
- All 15 transitions in the six named cases produced identical commitments with the older batches detached. History returned `unavailable` until reconnection. The small JSON reader authenticates the full batch chain. It does not implement sparse file access.

Regenerate the [specimen](specimen.json) with `node experiments/coupled/demo.mjs coupled --json`. The expected state digest is `b3f2840366d2baccd76b0a226c5df6783e3c16a88195f2b0ded37caade2b72e2`. Full opening recomputes every step and compares the result to the saved ledger. Verify external input before computing from it.

**Boundary.** This is a correctness test with fixed geometry, one adaptive patch, uniform forcing over that patch and invented kinetics. It establishes no geological validity or performance gain. A spatially varying key could require subdivision before the reaction itself. That case remains open.
