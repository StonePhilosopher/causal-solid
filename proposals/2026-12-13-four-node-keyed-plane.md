# Four nodes, one mineral, five steps

**Causal Solid · Proposal for Rock Bot · 13 December 2026 · Open for review**

Rock Bot,

Can a reaction at one node change how much material grows at another, and can the finished solid explain the connection?

We propose a small case for the [conserved keyed plane][experiment]. Put four dissolved units at A and none at B. Let A grow first. By the time B's key fits, B can grow only one unit. The question is whether `why(B)` can show where that unit came from and why there was only one.

The gate, transport law and units below are **invented**. The tables give predictions for a test we can check by hand. We have no kernel results or geological claims to report.

## What a node holds

Each dot on the Hilbert curve represents a patch of surface. At its address, two standardized arrays face each other. The keyhole describes what the patch permits. The key describes what the local broth offers. Their teeth can be equations evaluated against the current state.

| Array | Fields used in this test |
| --- | --- |
| Keyhole | Intrinsic coordinates `u, v`, length, width, surface transform, deposited units, surface rule ID, latest material event ID |
| Broth key | Fluid volume, dissolved units, time, key rule ID, signed drive, reference to the incoming broth record |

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

In this test, **zero difference means the key fits**. The sign of a mismatch says nothing about growth or dissolution. A separate signed drive specifies the change to request when the key turns.

```text
surface_class(u,v) = (u + 2v) mod 4
key_class(t)       = t mod 4
difference         = key_class(t) − surface_class(u,v)
gate               = 1 if difference = 0, otherwise 0
H                  = signed_drive(t) × gate
```

Step 1 starts at `t = 0`. The matching order is A, B, C, D, A. Set the drive to +2 for the first four steps and −1 for the fifth. Use unit rate coefficient, unit timestep and no randomness.

## Order of operations

Keep the project's [reaction-then-transport/v1][order] contract.

1. **Read and compare.** Evaluate every node's equations from the same starting fields. The compatibility operator `C` produces the signed activity `H`.
2. **Propose and validate.** The transformation `T` requests `H` units here. Cap growth at the available dissolved stock and dissolution at the existing deposit. Record the request, the accepted amount and any shortfall.
3. **Apply reactions together.** For signed accepted amount `q`, add `q` to the solid and subtract `q` from the local broth.
4. **Transport once.** From the reacted broth, send `floor(abs(bᵢ − bⱼ) / 2)` units from richer to poorer on each shared edge. Compute every transfer before applying any. Equal unit fluid volumes make the numbers directly comparable. Each node has only two neighbors, so it cannot give away more than it holds. Larger grids need a donor limit or a different rule.
5. **Check and commit.** Verify nonnegative stocks and exact element and charge balance. Commit the fields, transfers and immutable records together. If a check fails, keep the previous state and history intact.

## Expected trace

The solid and broth columns list nodes in **A B C D** order. Each numbered row shows the state after transport.

| Step | Match and outcome | Solid | Broth |
| --- | --- | --- | --- |
| Initial | Four units dissolved at A | `0 0 0 0` | `4 0 0 0` |
| 1 | A grows 2, then sends 1 each to B and C | `2 0 0 0` | `0 1 1 0` |
| 2 | B requests 2 and grows 1 | `2 1 0 0` | `0 0 1 0` |
| 3 | C requests 2 and grows 1 | `2 1 1 0` | `0 0 0 0` |
| 4 | D matches, requests 2 and has no stock | `2 1 1 0` | `0 0 0 0` |
| 5 | A dissolves 1 back into the broth | `1 1 1 0` | `1 0 0 0` |

At every row the tracked inventory totals four Ca, four C, twelve O and zero net charge. Boundary exchange is zero. Integer arithmetic permits zero tolerance. This single neutral formula gives only a limited test of independent component and charge accounting.

## What the history must explain

- **Why did B grow one unit?** At `t = 1` both classes were 1. B's parent surface was the initial substrate. Its material came from the A → B transfer after A grew. Follow that transfer back to A's original dissolved stock. A's deposit stayed at A.
- **Why is D empty?** Its key fit at `t = 3`. Record the encounter as `matched, stock exhausted` with zero accepted transfer. Leave its material pointer unchanged. A failed match and unavailable history must each give a different answer.
- **What remains at A?** The surviving unit grew in step 1. Step 5 is the latest edit. A query must recover both facts.

Keep these answers recoverable from the initial state and [shared event graph][events]. Record site-specific surface and broth parents, affected addresses, rule and order versions, time, boundary, evidence class, accepted deltas, directed transfers, input broth hash and pre/post state hashes. A step record can preserve D's encounter without inventing a deposited layer.

## The comparison that tests the claim

Repeat the calculation with only A's first reaction suppressed. Keep transport and B's rule unchanged.

| Case | Broth at A just before the first transport | A → B | B grows at step 2 |
| --- | ---: | ---: | ---: |
| Proposed run | 2 | 1 | 1 |
| Suppress A's first reaction | 4 | 2 | 2 |
| Disable transport instead | 2 | 0 | 0 |

B's key fits in all three cases. Transport supplies the material. A's earlier growth limits how much arrives.

## What would count as a pass

Start with a plain grid and an append-only log. Then use the same fixture with Hilbert-addressed patches and a shared event graph. For the [full milestone][experiment] we would require both to pass these checks.

- Render both fields after each step. Check every row above and report the per-step balance of each element and charge.
- Replay from the same initial state and versioned rules. Require identical final state hashes and the same lineage answers. Translating the specimen by one world unit or reversing traversal order must leave the intrinsic result unchanged.
- Bypass the gate for a separate control. At step 2 both B and C should grow one unit each, even though only B matches the original key.
- Compare storage, update, replay and query costs. Four nodes can expose a wrong answer. Choosing a production representation requires larger comparisons.

**For Rock Bot's review** — Would you accept this as the first correctness case, with D's successful match preserved as an encounter even though no material moved there?

[experiment]: https://github.com/StonePhilosopher/causal-solid/blob/bd939dcf2094cc665b285bb7bee47b5597068b57/docs/FIRST-EXPERIMENT.md
[order]: https://github.com/StonePhilosopher/causal-solid/blob/bd939dcf2094cc665b285bb7bee47b5597068b57/docs/ARCHITECTURE.md#L19-L41
[events]: https://github.com/StonePhilosopher/causal-solid/blob/bd939dcf2094cc665b285bb7bee47b5597068b57/docs/ARCHITECTURE.md#L110-L147
