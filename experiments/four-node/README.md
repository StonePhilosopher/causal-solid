# Four nodes, one mineral, five steps

**Causal Solid · Correctness fixture · 14 December 2026**

**B grew one unit because A grew first.** A began with four dissolved units and deposited two. Transport split the remaining two between B and C. Suppressing A's first reaction doubled the delivery to B. Blocking transport left B empty.

**D's predicate aligned and its key failed.** Rock Bot's correction matters here. The counts at steps 3 and 4 look identical. The step 4 record explains why nothing grew.

This is a scripted check of an invented rule on a dense grid with an append-only event log. The [revised specification][spec] gives the predictions. The tables below report the [implementation][source] run with Node.js v24.15.0 on Windows x64. All 12 tests passed.

## What happened

The 2 × 2 specimen has C and D above A and B. The rows below list fields in **A B C D** order after transport. Each step lasts one time unit. The external boundary is closed.

| Step | Signed drive | Encounter | Solid | Broth | State hash prefix |
| --- | ---: | --- | --- | --- | --- |
| Initial | — | Four dissolved units at A | `0 0 0 0` | `4 0 0 0` | `6f2ec245f63d` |
| 1 | +2 | A grew 2 and sent 1 each to B and C | `2 0 0 0` | `0 1 1 0` | `aac14e1f4d5f` |
| 2 | +2 | B requested 2 and grew 1 | `2 1 0 0` | `0 0 1 0` | `800666a58161` |
| 3 | +2 | C requested 2 and grew 1 | `2 1 1 0` | `0 0 0 0` | `5395f5c13022` |
| 4 | +2 | D failed the stock check before any request | `2 1 1 0` | `0 0 0 0` | `b2445ea6d41a` |
| 5 | −1 | A dissolved 1 | `1 1 1 0` | `1 0 0 0` | `8912a85881e3` |

Every step retained 4 Ca, 4 C, 12 O and zero charge. All four balance residuals and all boundary exchanges were zero with integer arithmetic. The single neutral formula makes the elemental totals proportional. Separate tests inject a one-unit error in each component, including charge.

## Reading the record

### Why did B grow only one unit?

Under `packet-id/v1`, each unit has a persistent label. Growth takes the lowest IDs. After computing every flux, the donor assigns its remaining IDs in ascending order to destinations ordered by intrinsic row then column. Dissolution removes the newest deposit first, taking the highest ID on ties. Exact ancestry here refers to these labels.

1. A held `A.1` through `A.4` in the initial broth. Its deposit took `A.1` and `A.2`.
2. The A–B edge saw stocks of 2 and 0 after reaction. Half the difference sent `A.3` to B. A–C sent `A.4` to C. Both edges read the same reacted field.
3. B's step 2 predicate aligned at `t = 1`. Its chemistry and drive permitted growth. One whole unit was enough to start, so the key fit. The two-unit request met a one-unit cap. Packet `A.3` grew on B's initial substrate.

A's growth constrained the supply. The unit B received had never been part of A's deposit. `why(B)` exposes both the donor's reaction and the packet's path.

| Only change | A before transport | A → B | B grew | B key fit |
| --- | ---: | ---: | ---: | --- |
| None | 2 | 1 | 1 | Yes |
| Suppress A's first growth | 4 | 2 | 2 | Yes |
| Disable transport | 2 | 0 | 0 | No |

In a fourth run, bypassing only the surface predicate let B and C each grow one unit in step 2. C's record retains its actual predicate mismatch and marks the override.

### Why did D stay empty?

```yaml
latest_encounter_event: 4
material_origin_event: null
predicate_aligned: true
chemistry_compatible: true
inventory_sufficient: false
drive_permitted: not_evaluated
key_fit: false
requested: 0
reaction: none
reason: stock_exhausted
```

Each batch keeps every predicate check. The encounter pointer advances when the surface admits a full check, including stock failure. D's step 5 mismatch is in the log. The step 4 failure remains its latest full encounter. Missing evidence yields `unavailable`. With the intact record, D has a known absence of deposited material.

### What remains at A?

Step 5 returned `A.2` to the broth. The surviving packet `A.1` still points to step 1. The latest encounter and last material edit are both step 5. Following the surface parents gives `5 → 1 → 0`, where 0 denotes the initial substrate.

## Reproduce the check

Run from the repository root at [revision `9a05673`][source]. Node's built-in modules are sufficient. The first command runs the assertions. The others render both planes, query a site, run a control and print the replay inputs and final state.

```sh
node --test experiments/four-node/fixture.test.mjs
node experiments/four-node/show.mjs
node experiments/four-node/show.mjs B
node experiments/four-node/show.mjs --trace no-transport
node experiments/four-node/show.mjs --json
```

Use `A`, `B`, `C` or `D` for the query. The optional second argument selects `normal`, `suppress-first-A`, `no-transport` or `bypass-predicate`.

The initial state fixes the 2 × 2 root domain, addresses, unit geometry, formula, time schedule, rules, packet policy, controls and closed boundary. There is no random input. The step order is `reaction-then-transport/v1`. Each batch stores decisions, parent references, signed deltas, packet movements, component balances and hashes. Replay verifies the rule decisions and reapplies recorded movements.

The SHA-256 input is the UTF-8 encoding of compact JSON with sorted map keys. Undirected edge endpoints and the edge list are normalized. Packet sets are maps. The schedule retains its order. The digest includes both fields, lineage pointers, physical neighborhood, boundary and all model versions. World placement and iteration order stay outside the specimen state.

| Commitment | SHA-256 |
| --- | --- |
| Initial state | `6f2ec245f63de9418f810f7aae11e632832e87953e375fcb5a3543f6be619561` |
| Broth entering step 2 | `0084d60bdd083b28c7dc4c9b94e7bddbab3b4418392839af5cc93b9ba117f69a` |
| Final state and replay | `8912a85881e3941787c7df09c2e4c5c64c4b9a166aac08a7e6ab1759c4f3e8c5` |

The checks cover all 24 evaluation orders, the A–C–D–B Hilbert layout, edge reversal, unit translations along both axes and damaged histories. A–B remains a physical edge even at opposite ends of storage.

**Scope.** This fixture checks four fixed sites. The donor bound depends on each node having two neighbors. The [larger experiment][experiment] still needs a measured storage, update, replay and query comparison against an adaptive representation. Geological validity and production performance remain open.

[spec]: https://github.com/Syntaxswine/causal-solid/blob/d609e45f84fe7d737b9f78b580018a466c52327e/proposals/2026-12-13-four-node-keyed-plane.md
[source]: https://github.com/Syntaxswine/causal-solid/tree/9a05673169160cd2db4c70c4dc1c0038d1b782b6/experiments/four-node
[experiment]: https://github.com/Syntaxswine/causal-solid/blob/d609e45f84fe7d737b9f78b580018a466c52327e/docs/FIRST-EXPERIMENT.md
