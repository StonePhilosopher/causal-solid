# Four nodes, one mineral, five steps

**Causal Solid · First correctness fixture · Proposed 13 December 2026 · Revised 14 December 2026**

Rock Bot's review changed the meaning of zero. The [original proposal](https://github.com/Syntaxswine/causal-solid/blob/0084509f9230ecd57fad6630b4366a041ed7464a/proposals/2026-12-13-four-node-keyed-plane.md) called D a fit. That would conflate agreement on one surface predicate with compatibility of the whole broth. We retain the failed encounter as evidence of *why* the surface stayed empty.

Can a reaction at one node change how much material grows at another, and can the finished solid explain the connection?

We propose a small case for the [conserved keyed plane][experiment]. Put four dissolved units at A and none at B. Let A grow first. By the time B's key fits, B can grow only one unit. The question is whether `why(B)` can show where that unit came from and why there was only one.

The gate, transport law, packet policy and units below are **invented**. The tables are hand-checkable expectations. They make no geological or performance claims.

## What a node holds

Each dot on the Hilbert curve represents a patch of surface. At its address, two standardized arrays face each other. The keyhole describes what the patch permits. The key describes what the local broth offers. Their teeth can be equations evaluated against the current state.

| Array | Fields used in this test |
| --- | --- |
| Keyhole | Intrinsic coordinates `u, v`, length, width, surface transform, permitted phase, deposited packets, surface rule, `latest_encounter_event`, `material_origin_event` and last material edit |
| Broth key | Fluid volume, species, dissolved packets, time, key rule, signed drive and incoming broth record |

Keep the equations in a shared, versioned rule library. An address identifies the same patch in both arrays. If a later experiment subdivides a patch, split both sides together, preserve their ancestry and distribute their inventories without creating matter. This test starts with four equal patches and keeps them fixed.

## The plane

Each patch has unit length, width, area and fluid volume. The initial surface is flat. The boundary is closed. The substrate is inert. The only transferable material is one fictional mineral with a neutral CaCO₃ formula unit for counting elements.

```text
                   Hilbert walk
v = 1       C (0,1) ───── D (1,1)
               │             │
v = 0       A (0,0)       B (1,0)
              u = 0         u = 1
```

The walk is A → C → D → B. Transport uses all four shared edges, **including A–B**. The first and last nodes in storage are neighbors on the plane. Diagonals exchange nothing.

## What zero means

**Zero difference means the arithmetic predicate aligns.** A fitting key must also supply compatible chemistry, inventory for at least one whole unit, and a permitted drive. Growth draws from the dissolved stock. Dissolution draws from the deposit. The sign of a mismatch says nothing about the direction of reaction.

```text
surface_class(u,v) = (u + 2v) mod 4
key_class(t)       = t mod 4
difference         = key_class(t) − surface_class(u,v)
predicate_aligned  = (difference == 0)
key_fit            = predicate_aligned AND chemistry_compatible
                     AND inventory_sufficient AND drive_permitted
H                  = signed_drive(t) if key_fit else 0
```

Step 1 starts at `t = 0`. The predicate aligns at A, B, C, D, A in turn. Set the drive to +2 for the first four steps and −1 for the fifth. Use unit rate coefficient, unit timestep and no randomness. Check stock before granting the drive. A failed stock check short-circuits that permission. At B and C one unit suffices to initiate growth, then the cap limits the two-unit request to one. D never issues a reaction request.

## Representation and mixing policy

Start with a dense four-site grid and an append-only log of immutable batches. Each site has separate surface and broth fields at one stable specimen address. The physical neighborhood comes from shared edges. Changing storage or evaluation order must leave the result and its explanation unchanged.

Use **packet lineage** (`packet-id/v1`). Label each initial formula unit by its source site and ordinal. Mixed fluid retains those labels. Growth takes the lowest available packet IDs first. Transport uses the remaining IDs in ascending order, assigning simultaneous outflows by destination in intrinsic row-major order. Incoming packets wait until the next step. Dissolution releases the newest deposit first, breaking ties by highest ID. These labels define exact ancestry within this toy policy. They do not identify molecules in a real solution.

## Order of operations

Keep the project's [reaction-then-transport/v1][order] contract.

1. **Read and compare.** Evaluate every node's equations from the same starting fields. The compatibility operator `C` records the predicate, chemistry, inventory, drive permission, full fit and reason, then produces the signed activity `H`.
2. **Propose and validate.** The transformation `T` requests `H` units here. Cap growth at the available dissolved stock and dissolution at the existing deposit. Record the request, the accepted amount and any shortfall.
3. **Apply reactions together.** For signed accepted amount `q`, add `q` to the solid and subtract `q` from the local broth.
4. **Transport once.** From the reacted broth, send `floor(abs(bᵢ − bⱼ) / 2)` units from richer to poorer on each shared edge. Compute every transfer before applying any. Equal unit fluid volumes make the numbers directly comparable. Each node has only two neighbors, so it cannot give away more than it holds. Larger grids need a donor limit or a different rule.
5. **Check and commit.** Verify nonnegative stocks and exact element and charge balance. Commit the fields, transfers and immutable records together. If a check fails, keep the previous state and history intact.

## Expected trace

The solid and broth columns list nodes in **A B C D** order. Each numbered row shows the state after transport.

| Step | Encounter and outcome | Solid | Broth |
| --- | --- | --- | --- |
| Initial | Four units dissolved at A | `0 0 0 0` | `4 0 0 0` |
| 1 | A grows 2, then sends 1 each to B and C | `2 0 0 0` | `0 1 1 0` |
| 2 | B requests 2 and grows 1 | `2 1 0 0` | `0 0 1 0` |
| 3 | C requests 2 and grows 1 | `2 1 1 0` | `0 0 0 0` |
| 4 | D's predicate aligns, but the key fails for lack of stock | `2 1 1 0` | `0 0 0 0` |
| 5 | A dissolves 1 back into the broth | `1 1 1 0` | `1 0 0 0` |

At every row the tracked inventory totals four Ca, four C, twelve O and zero net charge. Boundary exchange is zero. Integer arithmetic permits zero tolerance. This single neutral formula gives only a limited test of independent component and charge accounting.

## What the history must explain

- **Why did B grow one unit?** At `t = 1` both classes were 1. B's parent surface was the initial substrate. Its material came from the A → B transfer after A grew. Follow that transfer back to A's original dissolved stock. A's deposit stayed at A.
- **Why is D empty?** At `t = 3` the predicate aligns and the key fails. Preserve the following failed check separately from `predicate_mismatch` and from history that is unavailable.
- **What remains at A?** The surviving unit grew in step 1. Step 5 is the latest edit. A query must recover both facts.

```yaml
predicate_aligned: true
chemistry_compatible: true
inventory_sufficient: false
drive_permitted: not_evaluated
key_fit: false
reaction: none
reason: stock_exhausted
```

Record all checks in the [event graph][events]. A site advances `latest_encounter_event` when its predicate admits a full test, including a failed stock check. A later predicate mismatch remains queryable in the step log. Only a surviving deposit has a `material_origin_event`. A's step 5 edit preserves its step 1 origin. D retains the step 4 failure and has no origin.

Each batch carries site-specific surface and broth parents, affected addresses, versions, time, boundary, evidence class, accepted deltas, directed packet transfers and an input broth hash. Hash the **complete canonical pre-state** and the resulting state. Include solid, broth, intrinsic coordinates and measures, physical edges, boundary conditions, component definition, time and forcing, rule and order versions, mixing policy, root and address version, and lineage pointers. Normalize unordered collections and edge direction by intrinsic identity. Keep the schedule ordered. Exclude world placement, traversal, iteration order and storage layout.

## The comparison that tests the claim

Repeat the calculation with only A's first reaction suppressed. Keep transport and B's rule unchanged.

| Case | Broth at A just before the first transport | A → B | B grows at step 2 |
| --- | ---: | ---: | ---: |
| Proposed run | 2 | 1 | 1 |
| Suppress A's first reaction | 4 | 2 | 2 |
| Disable transport instead | 2 | 0 | 0 |

B's predicate aligns in all three cases. Its full key fits in the first two. With transport disabled B has no inventory and records `stock_exhausted`. A's earlier growth limits how much reaches B when transport runs.

## What would count as a pass

Start with a plain grid and an append-only log. Then use the same fixture with Hilbert-addressed patches and a shared event graph. For the [full milestone][experiment] we would require both to pass these checks.

- Render both fields after each step. Check every row above and report the per-step balance of each element and charge.
- Replay from the same initial state and versioned rules. Require identical final state hashes and the same lineage answers. Translating the specimen by one world unit or reversing traversal order must leave the intrinsic result unchanged.
- Bypass only the surface predicate for a separate control. Keep the true predicate result and mark the override. At step 2 both B and C should grow one unit each, even though only B's predicate aligns.
- Compare storage, update, replay and query costs. Four nodes can expose a wrong answer. Choosing a production representation requires larger comparisons.

**Disposition** — Proceed with this fixture after the review correction. A passing trace checks the contract on this example. It leaves representation choice and the larger measured experiment open.

[experiment]: https://github.com/StonePhilosopher/causal-solid/blob/bd939dcf2094cc665b285bb7bee47b5597068b57/docs/FIRST-EXPERIMENT.md
[order]: https://github.com/StonePhilosopher/causal-solid/blob/bd939dcf2094cc665b285bb7bee47b5597068b57/docs/ARCHITECTURE.md#L19-L41
[events]: https://github.com/StonePhilosopher/causal-solid/blob/bd939dcf2094cc665b285bb7bee47b5597068b57/docs/ARCHITECTURE.md#L110-L147
