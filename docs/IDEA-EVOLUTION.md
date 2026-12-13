# How the Causal Solid idea evolved

This document preserves the reasoning path that produced Causal Solid. It is
not a cleaned-up origin myth. It records the observations, metaphors,
corrections, rejected explanations, and implementation consequences in the
order they appeared so that a future agent can recover not only **what the
current model says**, but **why it says it**.

The conversation took place across 12–13 December 2026 between Professor and
Rock Bot. The immediate geological stimulus was a period-labeled Tsumeb
specimen described as **“calcite casts after calcite, with cerussite.”** The
broader result became a proposed representation for solids whose geometry and
causal history are one inspectable object.

## Reading this record

Three evidence levels are kept separate throughout:

- **Observed:** visible in the specimen or directly stated in its period label.
- **Interpretive:** a plausible account of those observations, still subject to
  testing.
- **Invented:** a mathematical or computational mechanism proposed for Causal
  Solid; it is not a claim about real mineral growth unless separately shown.

Corrections are intentionally retained. They expose the constraints that the
surviving idea had to satisfy.

---

## 1. The geological object that forced the question

### 1.1 An improbable period identification

The starting object is a fragile hollow Tsumeb specimen from drawer 12, one of
the red American West Jewelry boxes. Its period label reads:

> Calcite casts after calcite, with cerussite — Tsumeb, South West Africa

The historical wording and dealer context give the identification evidentiary
weight. The label is not infallible, but it should not be silently replaced by
a more familiar explanation simply because “calcite after calcite” seems
geochemically awkward.

Under 255 nm ultraviolet light the cast fluoresces red throughout. In ordinary
light the shell has an unusual silky sheen. Microscope views show that the
shell is not dried carbonate mud or cemented sand. It is an open,
interlocking, directionally grown framework of fine calcite laths or blades.
Adjacent bundles change orientation rapidly and meet along sutures. Those
shifting aligned domains plausibly produce the sheen by acting as many small
arrays of similarly oriented reflectors.

A side opening has nested, stair-stepped rims resembling a bismuth hopper. The
opening passes through the shell and appears grown rather than freshly broken.
It may be a corbelled aperture that successive growth fronts narrowed without
sealing.

### 1.2 Explanations considered and corrected

Several mechanisms were tested against the object:

1. **Unsupported free-standing epimorph.** A later calcite shell grew on an
   earlier calcite core, after which the core vanished. This preserved the
   label but initially lacked a convincing survival and fluid-access mechanism.
2. **Dolomite shell after calcite.** This is a familiar Tsumeb mechanism and a
   legitimate analytical alternative, but it would overturn rather than
   explain the credible period label. No analysis established it.
3. **Cemented sand or carbonate mud.** Sediment could have supported a fragile
   cast during dissolution. Macro-scale “waterline” textures encouraged this
   idea, but microscope images contradicted it: the wall is organized crystal
   growth, not a sediment fabric.
4. **Directionally intergrown calcite shell with a persistent aperture.** This
   became the leading interpretive model. Competing crystal fans could knit a
   self-supporting shell while the original substrate remained present. The
   aperture could later admit undersaturated fluid, allowing gradual core
   dissolution rather than a sudden unsupported collapse. Later calcite and
   cerussite could then line the cavity.

The specimen has not been analytically proved to follow model 4. The important
outcome was methodological: a satisfactory representation must preserve
sequences of growth, contact, enclosure, access, dissolution, and later cavity
growth without reducing the final object to a mesh plus a prose note.

### 1.3 The first modeling demand

The Tsumeb specimen suggested at least four episodes:

```text
early calcite substrate
  -> directionally intergrown later shell
  -> chemistry reversal and core dissolution through an aperture
  -> late cavity growth, including cerussite
```

A first computational sketch proposed a voxel cellular automaton or, later, a
more rigorous multiphase-field model. Each location would need material state,
crystal orientation, fluid accessibility, saturation, and event ancestry.
This immediately raised the harder question: **how can geometry retain the
causes that produced it without every point carrying an enormous duplicated
history?**

---

## 2. The Cartesian Vugg vision

At the edge of sleep, while thinking about René Descartes and the Cartesian
graph, Professor saw a vugg made of expanding parenthetical equations.
Elements resembled 3-D animation in which a flat plane is stretched in both
directions like repoussé. The equations tracked the object through time and
related its elements to one another.

The central reversal was:

> Descartes made geometry writable as algebra; this system would let evaluated
> causal algebra grow geometry while preserving the algebra that made it.

Nested parentheses became temporal strata. An operation did not merely replace
an earlier state; it wrapped, transformed, or constrained it:

```text
lineCavity(
  precipitateCerussite(
    dissolveCore(
      growCalciteShell(earlyCalcite, fluid_1),
      fluid_2,
      aperture),
    fluid_3),
  hostRock)
```

This was the first clear form of the **causal solid**: present geometry as the
evaluated result of an explicit, queryable history.

---

## 3. Escaping the giant per-point array

Professor identified the scaling problem immediately. If each point stores a
large variable array and explicit relationships to nearby points, memory and
update costs become unmanageable.

The proposed separation was:

1. **Cartesian fields** hold environmental quantities such as temperature,
   pressure, pH, species activity, flow, and experimental information.
2. **Sparse material/interface state** exists only where matter or an active
   reaction front requires detail.
3. **Object/contact graphs** preserve durable relations such as nucleated-on,
   impinged-with, enclosed, replaced, inherited-surface-from, and
   fractured-from.
4. **A shared event DAG** stores an event once while many cells reference its
   identifier.

The mnemonic was:

> The grid knows what is nearby. The objects know what touched. The event graph
> knows why it happened.

Spatial neighbors should normally be derived from coordinates, not stored as
mutable lists. Geological meaning belongs at the object and event levels.

---

## 4. Mathematical gates become a lock and key

Professor then asked whether potential interactions could be gated through
mathematics, including deliberately strange information such as “this crystal
can grow only on surfaces divisible by four.”

That produced a generic compatibility form:

```text
growth_rate = physical_rate
            * chemical_gate
            * surface_gate
            * causal_gate
```

A gate may be Boolean, continuous, or probabilistic. Informational experiments
may use modular classes, symmetry, topology, or causal ancestry, but those rules
must remain labeled **invented** unless tied to a physical mechanism.

Intrinsic coordinates are essential. A rule based on an arbitrary world-grid
coordinate would make mineralogy change when the whole specimen is translated.
Addresses should travel with the parent lattice, surface, object, or event
lineage unless an external field intentionally makes world position causal.

Professor recognized the one-dimensional form of this compatibility pattern as
the notches on a key:

- **vugg = lock:** geometry, surface history, and available sites;
- **broth = key:** chemistry, energy, flow, and information;
- **growth = click:** the durable material record of successful compatibility.

The crystal is neither lock nor key. It is evidence that the key turned.

---

## 5. Two overlapping state spaces produce an activity field

Professor described two multidimensional “planes” overlapping. Their
combination produced something like a heat map of activity.

The planes are better treated as state fields or manifolds:

```text
A_t(p) = local solid/lock state
B_t(p) = local broth/key state
C       = compatibility operator
H_t(p)  = C(A_t(p), B_t(p))
```

`H_t` is an activity field projected into physical space. It may contain
separate channels for calcite growth, cerussite growth, dissolution, twinning,
replacement, adsorption, or fracture. A geometric change is an evaluated
result of these competing fields rather than a direct instruction attached to
one point.

This heat-map layer is important. The lock and key do not directly become the
crystal. Their agreement creates a field of permitted or favored events, and
the material result records whichever events occur.

---

## 6. From snapshots to a replayable ledger

The next insight was that each `AB` pair describes one encounter and its output
transforms the inherited state:

```text
Delta_t = C(A_t, B_t)
A_(t+1) = Transform(A_t, Delta_t)
```

This turns vugg history into an event-sourced ledger instead of a pile of full
3-D snapshots. A reproducible event also needs the resulting delta, operator
version, timestep, boundary conditions, and random seed:

```text
event_t = {
  before,
  compatibility_rule,
  resulting_delta,
  boundary_conditions,
  rule_version,
  time,
  seed,
  after
}
```

The ledger makes several operations possible in principle:

- replay from an initial state or checkpoint;
- query the event that created or modified a surviving feature;
- retain the history of matter that later dissolved;
- distinguish identical-looking final solids with different lineages;
- reverse an event when its transform is genuinely invertible;
- distinguish an unavailable past from a known absence.

The current solid is a materialized view of the ledger, not the only thing the
system knows.

---

## 7. Both sides of the encounter transform

Professor corrected the one-sided model: each layer of compounding transforms
both `A` and `B`.

```text
(DeltaA_t, DeltaB_t) = C(A_t, B_t)
A_(t+1) = A_t + DeltaA_t
B_(t+1) = B_t + DeltaB_t
```

When calcite grows, the solid gains matter and changes its geometry, charge,
available faces, and future sites. The broth loses constituents, redirects its
flow, and may change pH, saturation, or temperature. Dissolution reverses some
exchanges; adsorption and transport may alter the broth even when no visible
growth occurs.

For a closed system:

```text
mass(DeltaA_t) + mass(DeltaB_t) = 0
```

An open system must also record boundary exchange `E_t`.

The history is therefore a braid, not a single chain. The vugg remembers what
the broth did, and the downstream broth is the transformed descendant of what
the vugg removed from or contributed to it.

---

## 8. The DNA analogy—and its correction

The coupled, inherited transformation sounded like DNA. The first analogy
treated the solid as genotype plus developmental history, the broth as an
expression environment, the compatibility field as regulation, and the grown
solid as phenotype.

That analogy was useful but initially misplaced the main difference. It said
that DNA remains comparatively stable while both sides of a causal-solid
encounter change. Professor corrected this:

> The transformations in biology occur through reproduction. The important
> difference is linear versus area.

Biological heredity packages coupled transformation into generational events:

```text
G_(n+1) = R(G_n^a, G_n^b, environment, mutation)
```

The descendant becomes an input to the next generation. The recursive form is
there; it is discretized by reproduction.

The more important representational distinction is dimensional:

- DNA is primarily addressed along a line by sequence position `i`.
- A vugg interaction is addressed over a surface `(u,v)` or volume `(x,y,z)`.
- Reproduction emits a descendant linear hereditary state.
- An `AB` encounter emits an activity field over many spatial locations at
  once.

This yielded the sharper formulation:

> DNA is a key written as a line of notches. A causal solid is heredity written
> over a surface.

One should not over-literalize the biological comparison. DNA folds and acts in
three dimensions, and causal solids need not reproduce organisms. The analogy
is about inherited state, compatibility, expression, transformation, and
lineage—not identity between geology and molecular biology.

---

## 9. Hilbert ordering turns area back into a line

Professor then proposed storing the spatial data as a line through a Hilbert
curve. This connects the area-written model back to a genome-like serialized
sequence.

A Hilbert ordering maps a grid location to a one-dimensional index while
preserving locality better than ordinary row-major order:

```text
(x, y)    <-> h
(x, y, z) <-> h
```

Each serialized locus may reference solid state, broth state, event ancestry,
and local transformations. Potential benefits include:

- cache-friendly neighborhood processing;
- compact storage of coherent spatial regions;
- run-based event deltas;
- partial streaming and replay;
- sequence comparison between states;
- a literal linear reading order for an area- or volume-written history.

The curve is an **ordering**, not the topology itself. Consecutive Hilbert
indices are spatially near, but every spatial neighbor is not necessarily
consecutive on the line. Physical neighborhoods must still come from decoded
coordinates or the spatial hierarchy.

Addresses should also remain stable as geometry changes. Running a fresh curve
only through the active surface could renumber the entire object after growth.
The safer design is a fixed or hierarchically stable lattice whose occupied and
active regions are sparse.

---

## 10. Variable area: measure-bearing Hilbert intervals

Professor extended the proposal: each Hilbert locus could carry an array, a
variable amount of represented area with dimensional units, and the
transformations applying to that space.

The resulting object is not best understood as one record per geometric point.
It is an adaptive quadtree for a surface or octree for a volume whose leaves
are serialized as Hilbert intervals:

```text
cell = {
  hilbert_range: [h_start, h_end],
  dimension: 2,
  level: 7,
  bounds: ...,
  measure: 0.42 mm^2,
  state: ...,
  event_ref: event_106
}
```

Bounds or scale are necessary in addition to area or volume. A measure says how
much space is represented, not where it is or what shape it occupies.

The hierarchy follows causal complexity:

- a uniform face may remain one large cell;
- an active reaction front subdivides into finer cells;
- later uniform children may merge;
- an event may refer to a few contiguous Hilbert ranges instead of millions of
  points;
- a transform may remain attached lazily to a coarse interval until a later
  query or interaction requires subdivision.

Dimensional bookkeeping must distinguish:

- **intensive quantities:** temperature, pH, saturation, orientation;
- **extensive quantities:** mass, moles, energy, total charge.

When cells split or merge, extensive quantities must be conserved while
intensive quantities may be inherited or re-evaluated. For example:

```text
new_volume = surface_area * growth_thickness
transferred_moles = area * flux * time
contained_moles = volume * concentration
```

A compact current abstraction is:

```text
H_i = (
  spatial_interval,
  dimension,
  measure,
  solid_state A_i,
  broth_state B_i,
  causal_transform,
  event_lineage
)
```

These are **measure-bearing Hilbert intervals**: linear loci that unfold into
variable-resolution patches of surface or volume.

---

## 11. Current synthesis

The current conceptual model can be stated in five layers.

### Layer 1: stable spatial address

An adaptive Cartesian hierarchy supplies stable 2-D or 3-D cells. Hilbert
ordering serializes its leaves without pretending the line is the complete
topology.

### Layer 2: coupled local state

Every active interval references a local solid state `A_i`, broth state `B_i`,
dimensional measure, and compact object identifiers.

### Layer 3: compatibility field

An operator evaluates chemical, crystallographic, topological, or explicitly
invented informational compatibility:

```text
H_i(t) = C(A_i(t), B_i(t), neighbors_i, rule_version)
```

### Layer 4: conservative paired transformation

Permitted activity produces paired deltas plus boundary exchange:

```text
(DeltaA_i, DeltaB_i) = T(H_i, A_i, B_i, measure_i, dt)
```

The transform may alter geometry, phase, composition, fluid state, measure,
and resolution. Conservation laws apply to extensive quantities.

### Layer 5: shared causal ledger

Affected intervals reference immutable events rather than duplicating their
histories. The current geometry is materialized from the initial state,
checkpoints, and replayable deltas. Durable features can answer why they exist.

In compact form:

```text
(A_(t+1), B_(t+1), Space_(t+1), Ledger_(t+1))
  = F(A_t, B_t, Space_t, Ledger_t, boundary_t, seed_t)
```

The proposal is therefore more than “voxels with metadata.” It is a coupled,
adaptive, measure-aware spatial process whose causal derivation is a first-class
part of the solid.

---

## 12. Invariants future implementations should preserve

1. **History is generative.** It participates in producing geometry rather
   than being attached afterward.
2. **Both sides transform.** Solid and environment have coupled descendant
   states.
3. **Conservation is explicit.** Boundary exchange is not hidden inside an
   unexplained delta.
4. **Spatial identity is stable.** Refinement, coarsening, translation, and
   remeshing must not silently change intrinsic predicates or ancestry.
5. **Resolution follows causation.** Quiet regions may remain coarse; active or
   disputed regions may refine.
6. **Ordering is not topology.** Hilbert adjacency assists storage but never
   substitutes for spatial neighborhood.
7. **Shared events prevent duplicated history.** Many cells can cite one event.
8. **Missing history differs from negative history.** “Not recorded” is not
   “did not occur.”
9. **Physical and invented gates remain distinct.** Arithmetic epitaxy is a
   valid experiment, not automatically a geological claim.
10. **Corrections remain visible.** Rejected models and revised interpretations
    are part of the project's evidentiary discipline.

---

## 13. What remains open

- Is Hilbert ordering measurably better than Morton/Z-order for the first
  kernel once implementation complexity is counted?
- Should the first prototype be a sparse cellular automaton, adaptive tree,
  provenance-annotated functional representation, or a deliberately small
  comparison of two forms?
- What is the minimum event schema that permits deterministic replay?
- How should non-invertible dissolution and lossy coarsening be represented?
- What identity survives a split, merge, topology change, or remesh?
- Which neighborhood queries remain efficient over variable-resolution Hilbert
  leaves?
- Can semiring annotations compactly answer lineage queries without storing an
  unbounded proof at each feature?
- How should uncertainty and conflicting interpretations attach to an event?
- Can the Tsumeb specimen eventually become a constrained benchmark using
  micro-CT, microscopy, and analytical mineral identification?

No implementation should silently answer these questions by accident.

---

## 14. Guidance for future agents

Before modifying the core representation:

1. Read this document, `CONCEPT.md`, `ARCHITECTURE.md`, and
   `FIRST-EXPERIMENT.md`.
2. State which layer your proposal changes: address, state, compatibility,
   transform, or ledger.
3. Preserve the distinction between an observed specimen feature, an
   interpretive geological mechanism, and an invented computational rule.
4. Test the proposal against the project invariants above.
5. Record rejected alternatives and the evidence that rejected them.
6. Do not let an implementation convenience erase the coupled `A/B` history.
7. Treat Hilbert ordering and variable-area intervals as promising design
   decisions to test, not settled performance claims.

The shortest reliable summary is:

> A causal solid is an adaptive spatial object whose local solid and
> environmental states meet through compatibility fields, transform one
> another conservatively, and leave a replayable lineage. A Hilbert-ordered,
> measure-bearing hierarchy may let that area-written heredity be stored and
> read as a compact line.

---

## 15. 2026-12-13 model-review correction layer

**Evidence class: external technical critique followed by invented model
revision.**

After the first evolution record was published, Professor passed it to Claude
for a model-and-document review. The reviewer had read only this file—not
`CONCEPT.md`, `ARCHITECTURE.md`, or `FIRST-EXPERIMENT.md`—and explicitly did not
review the geology in Section 1.

This section is appended rather than rewriting the earlier conversation. The
original sections remain evidence of how the model developed. Where this layer
conflicts with Sections 4, 6, 7, 9, 10, 11, or the earlier closing summary,
**this dated layer is the current design**.

### 15.1 Why the first notation was insufficient

The review identified three errors that change what the first kernel computes:

1. The additive notation in Section 7 cannot express phase, orientation,
   topology, graph, identity, or refinement changes. Broth transport between
   cells was also absent.
2. Total mass balance was too weak. Conservation must be checked per conserved
   component over all cells, including boundary exchange.
3. The event schema accidentally stored `before` and `after` states, contradicting
   the event-sourced claim. It also lacked parent events, affected regions, and
   evidence level.

The review also found symbol drift, unsigned growth gates, an unresolved
intrinsic/world-coordinate conflict, redundant interval fields, and an early
nested expression that made successive broth states appear unrelated.

Those criticisms are accepted.

### 15.2 Fixed symbol convention

From this layer onward, symbols have one meaning:

```text
C : (A, B, neighbors, rule_version) -> H
T : (H, A, B, measure, dt)          -> (dA, dB)
```

- `A` is solid/material state.
- `B` is broth/environmental state.
- `H` is the signed, possibly multichannel activity field.
- `T` proposes reaction deltas.
- `apply` performs numeric or structural state changes.
- `transport` moves broth between cells and across boundaries.
- `I_i` is an interval record; the earlier use of `H_i` for that record is
  retired so `H` remains reserved for activity.

### 15.3 Versioned update order

The first kernel chooses **reaction then transport** as an operator-splitting
scheme:

```text
H_t                    = C(A_t, B_t, neighbors, rule_version)
(dA_t, dB_t)           = T(H_t, A_t, B_t, measure, dt)
A_(t+1)                = apply(A_t, dA_t)
(B_(t+1), E_t)         = transport(
                           apply(B_t, dB_t),
                           boundary_conditions,
                           dt)
```

This ordering is not mathematically inevitable. Transport-then-reaction, Strang
splitting, and fully coupled integration are valid alternatives and may produce
different results. Therefore the architecture names this choice:

```text
step_order_id = reaction-then-transport/v1
```

Every event records `step_order_id`. Replay must use the same ordering and
version. A future ordering is a new version, not a silent implementation change.

`apply` is deliberately not addition. A delta may change phase, orientation,
topology, object membership, graph edges, or adaptive resolution. `transport`
operates even in broth cells that never meet solid and returns net boundary
exchange `E_t`.

This explicit descendant update also supersedes the unrelated `fluid_1`,
`fluid_2`, and `fluid_3` appearance in Section 2. Each broth state descends from
the previous reaction and transport step.

### 15.4 Signed channels and competition

For process channel `m`:

```text
rate_m = k_m
       * drive_m(saturation, ...)
       * chemical_gate_m
       * surface_gate_m
       * causal_gate_m
```

`drive_m` is signed: positive favors growth and negative favors dissolution.
Gates lie in `[0, 1]`. The first kernel has one mineral channel, so the sign
selects growth or dissolution. A later multichannel kernel must evaluate all
candidates from the same pre-state and use a documented deterministic or
stochastic conflict resolver; iteration order must never choose the winner by
accident.

### 15.5 Component-wise conservation

For every conserved component `k`—at minimum each chemical element and
charge—with `E_k` positive for net amount leaving the domain:

```text
sum_i [ n_k(dA_i) + n_k(dB_i) ] + E_k = 0
```

Internal transport cancels globally. A numerical implementation declares a
tolerance and checks this identity at every step. A closed domain has
`E_k = 0`; an open domain records every nonzero boundary exchange.

### 15.6 Corrected event schema

Ordinary events contain deltas and lineage, not full state snapshots:

```text
event = {
  id,
  parents: [event_id, ...],
  affected: [hilbert_range, ...],
  rule_id,
  rule_version,
  step_order_id,
  inputs_hash,
  delta: {dA, dB, E},
  outputs_hash,
  boundary_conditions,
  sim_time,
  dt,
  seed,
  rng_stream,
  evidence_level,
  confidence
}
```

An active interval stores only its `latest_event`; earlier history is recovered
through `parents`. Content-addressed initial state plus replay reconstructs the
run. Full states may exist as derived checkpoints for performance, but they are
not ordinary event payloads or the source of truth.

### 15.7 Address frames and interval records

The adaptive hierarchy is fixed in the **specimen frame**, not the world frame.
Crystallographic predicates use the parent crystal's lattice frame. Moving the
whole specimen in world space cannot change an intrinsic gate.

Hilbert keys may change if a root cell expands. The implementation must reserve
a root domain large enough for the experiment or include a versioned root
identity in the address.

The corrected interval record is:

```text
I_i = {
  hilbert_range,
  dimension,
  tree_level,
  patch_id,
  bounds_cache,
  measure,
  solid_state,
  broth_state,
  latest_event
}
```

On a flat grid, range and tree level determine bounds and nominal measure, so
stored bounds are caches. A 2-D surface embedded in 3-D requires a patch or
chart identifier and its own measured area.

### 15.8 Evidence labels and prior-art boundary

The reviewer correctly noted that defining evidence levels at the beginning was
not enough. Sections 2–11 are predominantly **invented**. Section 1 mixes
observation with interpretation. Future edits should tag substantive claims as
`[observed]`, `[interpretive]`, or `[invented]` at the section or claim level.

For the preserved historical layer, use this status map:

| Earlier section | Current evidence class |
|---|---|
| 1.1 | observed label, UV response, photographs, and microscopy; proposed aperture origin is interpretive |
| 1.2–1.3 | interpretive geology followed by an invented modeling demand |
| 2–7 | invented concept, architecture, and process notation |
| 8 | invented and deliberately limited analogy |
| 9–11 | invented representation proposal and synthesis |
| 12–14 | invented implementation invariants, questions, and agent guidance |

The reviewer also required a clearer prior-art boundary. Causal Solid combines
established fields:

- [PFLOTRAN's reactive-transport model](https://pflotran.org/documentation-release/theory_guide/mode_reactive_transport.html)
  already couples transport, chemistry, mineral reaction, and component-wise
  conservation, including operator-splitting methods.
- Level-set, phase-field, and phase-field-crystal models already evolve
  interfaces, grains, orientations, and defects.
- [`p4est` and related space-filling-curve AMR](https://p4est.github.io/papers/BursteddeWilcoxGhattas11.pdf)
  already serialize and partition adaptive quadtree/octree leaves.
- [Event sourcing](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/event-sourcing-pattern.html),
  W3C PROV, and provenance semirings already supply immutable histories,
  materialized views, and derivation logic.
- History-based CAD's persistent/topological naming problem already asks what
  feature identity survives edits, splits, merges, and replay.

The detailed cited map is in
[`RESEARCH-LANDSCAPE.md`](RESEARCH-LANDSCAPE.md). The potentially distinctive
claim is only the integration of coupled reactive spatial evolution, adaptive
measure-bearing representation, and compact feature lineage. That remains a
research hypothesis until a baseline experiment demonstrates a real capability
or tradeoff.

### 15.9 Revised first-kernel pass/fail contract

The first kernel is a bounded 2-D experiment with one mineral, one neutral
mineral-forming dissolved formula unit with declared elemental stoichiometry,
a deterministic broth transport rule, a specimen-frame substrate, and a fixed
root domain. The schedule first drives growth and then reverses the signed drive
to produce dissolution.

It passes only if:

1. replay from identical initial state, rule versions, timestep schedule,
   `step_order_id`, and random stream reproduces an identical final state hash;
2. every tracked element and charge satisfies component-wise conservation at
   each step within a declared tolerance, including boundary exchange;
3. `why(cell)` returns the latest event and a traversable parent chain to the
   initial substrate, including rule version, step order, affected interval,
   hashes, and evidence class;
4. storage size, update cost, replay cost, and `why(cell)` query cost are
   reported against a uniform voxel grid with a conventional append-only event
   log.

A visually interesting pattern is not a pass. The experiment must show what the
adaptive shared-lineage representation buys—or show honestly that the simpler
baseline is better at this scale.

### 15.10 Current plain-language summary

The DNA and heredity metaphors remain useful records of discovery, but they are
not needed for the technical definition:

> A causal solid is an adaptive spatial object whose local solid and
> environmental states meet through compatibility fields, transform one
> another under component-wise conservation, and leave a replayable feature
> lineage. Hilbert-ordered, measure-bearing intervals are one representation to
> test against a plain spatial grid and event log.
