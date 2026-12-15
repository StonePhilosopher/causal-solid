# First experiment: the conserved keyed plane

## Question

Can a minimal 2-D causal solid combine signed local compatibility, broth transport, component-wise conservation, and compact replayable lineage—and demonstrate a measurable difference from a plain voxel-grid baseline?

## Initial state

- one planar substrate with intrinsic integer coordinates `(u,v)` in the specimen frame;
- one candidate deposited mineral;
- one neutral dissolved mineral-forming formula unit with declared elemental
  stoichiometry and net charge;
- one deterministic transport rule on the broth grid;
- one time-varying broth key;
- one fixed root domain large enough that addresses do not change;
- no claim of mineralogical realism.

## Gate and drive

Use a deliberately legible intrinsic rule:

```text
surface_class(u,v) = (u + 2*v) mod 4
key_class(t)       = t mod 4
predicate_aligned  = surface_class(u,v) == key_class(t)
key_fit            = predicate_aligned AND chemistry_compatible
                     AND inventory_sufficient AND drive_permitted
rate(u,v,t)        = k * signed_drive(t) if key_fit else 0
```

The schedule first makes `signed_drive` positive to grow the mineral, then negative to dissolve part of it. One mineral channel means the sign selects growth or dissolution; there is no unresolved multichannel conflict.

The [four-node correctness fixture](../proposals/2026-12-13-four-node-keyed-plane.md)
requires at least one transferable unit in the direction of the drive. An
aligned but exhausted site fails compatibility. Preserve that decision with
zero reaction and a distinct reason. The negative control bypasses only the
surface predicate. Chemistry, stock and drive checks still apply.

## Step contract

```text
H_t                    = C(A_t, B_t, neighbors, rule_version)
(dA_t, dB_t)           = T(H_t, A_t, B_t, measure, dt)
A_(t+1)                = apply(A_t, dA_t)
(B_(t+1), E_t)         = transport(
                           apply(B_t, dB_t),
                           boundary_conditions,
                           dt)
```

Every accepted batch writes one immutable event containing parent IDs, affected ranges, rule version, pre/post state hashes, `(dA, dB, E)`, timestep, deterministic random stream if used, and evidence class.

The experiment fixes `step_order_id = reaction-then-transport/v1`. That choice
is recorded in every event because a different operator ordering may change the
result and therefore constitutes a different replay semantics.

### Transport at an interior donor

The [4 × 4 fixture](../experiments/interior-donor/README.md) tests
`half-difference-limited/v1` with `largest-remainder-intrinsic-edge/v1`.
The original four sites retain `half-difference/v1` and their replay hash.

Read every edge from the same reacted field. Resolve all outgoing requests
at each donor against its available stock. Grant full demand when possible.
Otherwise assign each edge the integer floor of its proportional quota, then
one additional unit in descending fractional-remainder order until the stock
is allocated. Break exact ties by the intrinsic undirected edge ID. Fix all
grants before selecting packets. Record requested units, granted units and
shortfall on every physical edge. An arrival cannot fund another request in
the same step.

The [two ancestry queries](ARCHITECTURE.md#material-ancestry-and-influence-ancestry)
must agree under storage permutations and rigid motions of the labeled
specimen. This is a correctness condition before comparing representations.

## Required outputs

1. rendered solid and broth field after each step;
2. immutable event DAG with each active interval pointing only to its latest event;
3. query from any deposited cell to the exact rule, time, parent surface, broth state hash, and event chain that permitted it;
4. per-step balance report for every declared element and charge;
5. deterministic replay report comparing final state hashes;
6. translation test proving that specimen-frame behavior is unchanged when the object moves in world space;
7. negative control with the compatibility gate disabled;
8. baseline comparison with a uniform voxel grid plus an append-only event log.

## Pass/fail boundary

The experiment passes only if:

1. replay from the same initial state, rule versions, timestep schedule,
   `step_order_id`, and random stream produces an identical final state hash;
2. for every conserved component `k`,

   ```text
   sum_i [ n_k(dA_i) + n_k(dB_i) ] + E_k = 0
   ```

   holds at every step within a declared tolerance;
3. `why(cell)` returns a traversable event chain to the initial substrate;
4. storage size, update cost, replay cost, and query cost are reported against the plain-grid baseline.

A visible pattern alone is not success. The first experiment must reveal what the adaptive shared-lineage representation buys—or show that the simpler baseline is better at this scale.

## Scientific boundary

The [measured comparison](../experiments/layouts/README.md) tests one dense
log, one shared graph and a Hilbert-ordered representation of the graph and
paired fields. It uses dense unit-site scratch arrays for computation. Adaptive
numerical resolution and the production choice remain separate questions.

Passing demonstrates an inspectable information-gated process with transport, conservation, and lineage. It does not establish geological validity, large-scale performance, or a relation to real crystal epitaxy.
