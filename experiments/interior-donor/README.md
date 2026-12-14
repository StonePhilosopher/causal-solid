# Four packets for four neighbors

**Causal Solid · Interior-donor correctness fixture · 14 December 2026**

**Four neighbors each asked for two units. Each received one.** The ledger preserves the four units of unmet demand. The donor never spent more than it held.

This is a one-step check of an invented allocation rule on a closed 4 × 4 plane. The [code and tests][code] use the dense grid and packet convention from the [four-node reference][first]. The representation comparison remains open.

## Two questions for the same event

**Material ancestry** follows the actual packet. **Influence ancestry** follows the decisions that constrained its supply. A reaction belongs on a material path only if that packet took part in it.

The original `why(B)` now returns these answers separately.

| Answer | Evidence |
| --- | --- |
| `material` | `A.3` began in A's broth, crossed A–B at step 1 and grew at B at step 2. |
| `influence` | A consumed `A.1` and `A.2`. That growth reduced A's donor stock from four to two. The edge could then supply one unit to B. |

The query moves donor facts from the annotated transport entry into `influence`. The recorded four-node batches and final hash remain unchanged. In the new fixture a rejected delivery can have an empty `material` list and a complete `influence` record. A missing edge record yields `unavailable`.

## The specimen

Sites keep their intrinsic IDs through every rotation, reflection and storage permutation. G is at `(2,1)`, one of four interior sites. The two fields below show the symmetric run. All solid amounts stay zero in this run.

```text
Sites        Broth before    Broth after
M N O P      0 0 0 0         0 0 0 0
I J K L      0 0 0 0         0 0 1 0
E F G H      0 0 4 0         0 1 0 1
A B C D      0 0 0 0         0 0 1 0
```

The graph contains 24 undirected shared edges. Each edge ID pairs its two intrinsic site IDs in ascending order. G's neighbors in edge order are **C, F, H, K**. The Hilbert walk `ABFEIMNJKOPLHGCD` changes storage order only.

## Allocation contract

Use `reaction-then-transport/v1`, `half-difference-limited/v1` and `largest-remainder-intrinsic-edge/v1`. Time starts at zero, the timestep is one, the boundary is closed and there is no randomness.

1. Read every edge from the same post-reaction stocks. Request `floor(abs(bᵢ − bⱼ) / 2)` from the richer site. Record a row even for zero demand.
2. Group outgoing requests by donor. Let `S` be the available stock and `R` the total requested. When `R ≤ S`, grant every request in full.
3. Otherwise give an edge requesting `r` units its base `floor(S × r / R)`. Rank the remaining claims by `(S × r) mod R`, highest first. The common denominator is `R`. Products and remainders use exact integer arithmetic.
4. Give one extra unit to each leading edge until the budget is spent. Resolve equal remainders by ascending intrinsic edge ID. Record `shortfall = requested − granted`.
5. Once all donors have fixed their grants, assign the remaining packet IDs in ascending order to edges in ascending ID order. An incoming packet first becomes available for spending in the next step.

For each donor, the grants sum to `min(S, R)`. Every request reads the same field. Each donor's quota depends only on integer totals and a fixed ranking. Shuffling the work cannot change those inputs, the ranking or the packet assignment.

## The asymmetric control

G holds five units. C, F and H are empty. K holds two. Each of the other twelve sites holds one so every other edge requests zero.

| Edge | Request | Quota | Base | Remainder | Grant | Shortfall | Packets |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| CG | 2 | 10/7 | 1 | 3/7 | 2 | 0 | G.1, G.2 |
| FG | 2 | 10/7 | 1 | 3/7 | 1 | 1 | G.3 |
| GH | 2 | 10/7 | 1 | 3/7 | 1 | 1 | G.4 |
| GK | 1 | 5/7 | 0 | 5/7 | 1 | 0 | G.5 |

GK wins the first extra unit with the largest fraction. CG wins the last one in a three-way tie. GK receives packet G.5 even though its remainder ranked first. This checks that grant ranking and packet selection happen separately.

## Six runs

The vectors below use C, F, H, K order and describe G's outgoing edges. The drive is zero except in `growth`. Sites start empty unless specified. Digests are the first twelve hex digits of the complete canonical SHA-256 state commitments.

| Case | Initial broth and reaction | Requests | Grants | Shortfalls | Pre-state | Replayed state |
| --- | --- | --- | --- | --- | --- | --- |
| `symmetric` | G has 4 | 2 2 2 2 | 1 1 1 1 | 1 1 1 1 | `265368985911` | `019dd966f161` |
| `asymmetric` | G has 5, K has 2, background as above | 2 2 2 1 | 2 1 1 1 | 0 1 1 0 | `3232e4b0a0be` | `96040b3653c6` |
| `denied` | G has 3 | 1 1 1 1 | 1 1 1 0 | 0 0 0 1 | `b00e862f1318` | `922706f7fde7` |
| `growth` | G has 8 and grows 4 | 2 2 2 2 | 1 1 1 1 | 1 1 1 1 | `de183d0b1aee` | `e592d5e05cb1` |
| `unreacted` | G has 8 | 4 4 4 4 | 2 2 2 2 | 2 2 2 2 | `c4127cd83a8d` | `5d0c0e0da134` |
| `relay` | G has 8 and H has 4 | 4 4 2 4 | 3 2 1 2 | 1 2 1 2 | `d1f3640ad7aa` | `9d53535574f6` |

In `relay`, H sends two units each to D and L. Those four units came from H. Its incoming packet G.6 remains at H. In `denied`, K receives nothing. Its influence answer preserves the tied requests that consumed the budget.

**Symmetry boundary.** The tied shortfall rotates and reflects with the labeled specimen. Three indivisible packets cannot be split equally four ways. An exact tie needs a convention. Reassigning IDs from world coordinates after a turn could pick a different loser. The fixture keeps IDs attached to the specimen. Repeated ties can favor the same edge over time. Long-term fairness remains an open question.

## Verification and reproduction

At [revision `f061c27`][code], Node.js v24.15.0 on Windows x64 passed 22 tests, including the original 12. The checks covered all eight square symmetries, four storage layouts crossed with four evaluation orders per case, every permutation of the four donor edges and all 24 orderings of the four symmetric packet labels. A separate check covered 6,875 integer allocation cases. These tests sample full-plane permutations and exhaust the indicated local permutations.

All six cases conserved every packet. Ca, C, O and charge residuals were zero with exact integer arithmetic. The single neutral formula keeps the elemental counts proportional. Replay rejected changed demand, shortfalls, packet assignments, parents, versions and balance records.

Run from the repository root. The default view renders the fields and all 24 edge records. The site query selects broth. The JSON option includes the initial state, event and resulting state.

```sh
node --test
node experiments/interior-donor/show.mjs
node experiments/interior-donor/show.mjs asymmetric
node experiments/interior-donor/show.mjs denied K
node experiments/interior-donor/show.mjs growth --json
node experiments/four-node/show.mjs B
```

This checks a bounded allocation contract. It makes no claim about adaptive storage, physical diffusion or geological validity.

[code]: https://github.com/Syntaxswine/causal-solid/tree/f061c275a64805f76ddb730b1d7640166e0dd59e/experiments/interior-donor
[first]: https://github.com/StonePhilosopher/causal-solid/tree/f18912427569e832b336ff0f3ab77519ec2b7234/experiments/four-node
