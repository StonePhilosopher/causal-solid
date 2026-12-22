# Mineral initiative through surface barriers

**Status:** implementation-ready proposal and integration brief
**Date:** 2026-12-21
**Scope:** Causal Solid experiment design, with an audit of what the Vugg Simulator already models
**Depends on:** [One key, two surfaces](../experiments/surface-key/README.md), [Hilbert-volume MVT reconstruction](../experiments/hilbert-volume/README.md)

## The question

Suppose one local broth is supersaturated with respect to five minerals. Those minerals share one or more limiting dissolved species. All five are thermodynamically allowed, but the broth does not contain enough material for every possible crystal to grow.

**Which mineral receives the shared reagents?**

This is the game-design meaning of mineral **initiative**. Minerals are not passive decorations placed after the simulation decides what happened. Every eligible mineral–surface encounter can make a claim on finite stock. A successful claim consumes reagents, changes every remaining saturation state, occupies or creates surfaces, and therefore changes what can happen next.

The existing shared-surface experiment proves only a narrow geometric result: one unchanged key can admit growth on either a cavity wall or an exposed crystal face, and the new crystal can publish a face eligible for the next pulse. Its PbS chemistry is illustrative. Its lower-face-ID allocation rule is deterministic test scaffolding, not geology.

This proposal asks how the same surface system could host a chemically meaningful initiative race without pretending that one guessed score is a physical law.

## Observation must not become causation

> **The resolution of our observation should never change the geology.**
>
> When finer observation reveals something genuinely new, the resulting change must be attributable to that new evidence.

This separates two operations that an adaptive simulation must never confuse:

- **Representation-only refinement** observes the same physical opportunity with more triangles, Hilbert leaves, voxels, samples, or numerical precision. It may improve an estimate, but it must conserve physical identity, measure, aggregate propensity, and the resolved event within the declared numerical contract.
- **Evidence-bearing refinement** discovers a physically relevant distinction that the coarser state did not represent: separate exposed patches, a newly resolved defect or kink population, a coating, a blocker, a transport gradient, or another named fact. It may change eligibility or initiative, but the event testimony must identify the new evidence and the term it changed.

Refinement is therefore not permission to change the answer. A changed answer needs a causal receipt.

The converse also matters:

> **The answer can remain unchanged even when its causal explanation changes.**

An exposed site may remain ineligible while evidence-bearing refinement reveals a different coating, blocker, or transport barrier. The unchanged outcome does not make the new evidence irrelevant. Outcome testimony and causal testimony are therefore separate products:

- **outcome testimony** records whether the encounter was admitted, rejected, or allocated matter;
- **causal testimony** records every currently evidenced cause that was sufficient to prevent or modify that outcome;
- **counterfactual testimony** records what minimal physical changes would make the encounter eligible or change its allocation.

Recording only the first obstruction encountered by one traversal is not a complete causal explanation. Removing it may merely expose another independently sufficient obstruction. A changed answer needs a causal receipt; a changed explanation needs one too.

## The central correction: reward and barrier are not one linear score

For a candidate mineral `m`, the local broth gives a precipitation affinity:

```text
Ω_m = Q_m / K_m
A_m = R T ln(Ω_m)
```

- `Ω_m <= 1`: precipitation has no positive thermodynamic drive.
- `Ω_m > 1`: precipitation can lower free energy.
- `A_m` describes how strongly the reaction is driven, not how quickly it will begin.

A surface encounter also has an effective activation barrier `ΔG‡(m,s)`. The deeper final free-energy valley and the height of the pass into it are different facts. A very favorable mineral behind a high nucleation barrier may lose the first reagents to a less favorable mineral that already has a compatible exposed face.

A useful event propensity has the qualitative form:

```text
a(m,s) = access(s)
       × active_area(s)
       × kinetic_prefactor(m,s,T)
       × driving_force_term(A_m)
       × exp[-ΔG‡(m,s) / (R T)]
```

The exact functions and units must be chosen and calibrated deliberately. The architecture matters before the constants do.

### The cheapest surface is important, but not sufficient

The cheapest eligible surface often dominates because the barrier enters exponentially. However, initiative should first be calculated for each **mineral–surface event**, not once per mineral and not merely from the cheapest surface in a node.

A mineral's aggregate local initiative can be defined as the sum of its eligible event propensities:

```text
initiative(m, node) = Σ_s a(m,s)
```

This preserves two truths:

1. one exceptionally favorable seed can dominate;
2. hundreds of merely adequate sites can collectively outrun one perfect site.

The minimum barrier is therefore a useful diagnostic—“best doorway”—but the population of **physically distinct opportunities** decides the race.

### Subdivision must not manufacture doorways

The index `s` above ranges over physical growth opportunities, not triangles, Hilbert leaves, voxels, or other computational fragments. Refining the representation of one unchanged surface must not multiply its initiative.

If one physical opportunity is represented by fragments `f`, its propensity is an integral over conserved measure:

```text
a(m,s) = Σ_f ∫_f rate_density(m,s,x) dA
```

Splitting or merging those fragments may improve the numerical estimate, but must preserve the opportunity identity, total represented area, and aggregate propensity within the declared tolerance. A hundred genuinely independent kink sites, defects, seeds, or separated exposed patches may collectively outrun one excellent site. Cutting one excellent patch into a hundred polygons does not create a hundred competitors.

The numerical contract must be stronger than visually similar totals. Two physically equal footprints can acquire slightly different floating-point areas after subdivision, and a draw at an allocation boundary can then choose a different winner. The conserved physical measure is authoritative across representation-only refinement. Derived fragment measures must reconcile to it by a declared deterministic rule (for example exact/fixed-point measure, a residual assigned canonically, or another tested conservation scheme), and boundary comparisons must use one canonical ordering and precision policy. A tolerance that merely declares two totals “close” is not enough if those totals still enter the winner calculation differently.

This is the same intensive/extensive distinction already used by Causal Solid's [measure-bearing Hilbert intervals](../docs/IDEA-EVOLUTION.md#10-variable-area-measure-bearing-hilbert-intervals): local rate density may be inherited or re-evaluated, while integrated propensity over unchanged physical measure is conserved under a representation-only refinement.

## What can contribute to the effective barrier?

These are not fourteen numbers that must be implemented immediately. They are a ledger of distinct causes that must not be silently collapsed into “surface cost.”

| Barrier or gate | Meaning at one mineral–surface encounter | First useful model |
|---|---|---|
| Interfacial creation | A new embryo creates mineral–fluid interface; tiny embryos pay high surface cost | Mineral-specific category or calibrated `γ`, clearly marked as proxy |
| Wetting / heterogeneous nucleation | A substrate may lower interfacial cost | Pair-specific mineral-on-surface term |
| Lattice or structural match | Epitaxy or a compatible motif can make attachment easier | Pair + face-orientation modifier, not just host name |
| Ion desolvation | Hydrated ions must shed water before lattice incorporation | Mineral/species kinetic term where evidence exists |
| Complex breakup and speciation | Total elemental abundance may not equal usable growth units | Activities of explicit aqueous species; unknown otherwise |
| Structural ordering | Ingredients may need a particular site order | Mineral-specific ordering state or induction term |
| Polymorph reconstruction | The stable structure may require more rearrangement than a metastable phase | Competing phase-specific barriers |
| Face topology | Flat terraces, steps, edges, defects, and kink sites differ | Site-class or active-step-density term |
| Attachment orientation | An arriving unit may still need to rotate, desolvate, and migrate | Face-specific kinetic prefactor |
| Impurity poisoning | Trace species can pin steps or occupy productive sites | Explicit poison/film occupancy where supported |
| Lattice strain | Mismatch, substitution, or stressed overgrowth raises cost | Pair/composition-dependent strain term |
| Transport access | Reagents may exist in bulk but not reach this surface fast enough | Local diffusion/advection supply factor |
| Electrostatic access | Surface charge and pH can attract or repel growth units | Deferred until a defensible surface-charge model exists |
| Geometric access | A site may be buried, coated, obstructed, dry, or have insufficient clearance | Hard eligibility gate with an explicit blocker |

Competition for a shared reagent is not itself a microscopic nucleation barrier. It is the consequence of resolving several eligible event rates against one finite inventory.

## Proposed event model

Each candidate is an encounter, not just a mineral name:

```typescript
interface GrowthEncounter {
  mineral: MineralId;
  surface: SurfaceSiteId;
  chemistryCell: CellAddress;
  reaction: StoichiometricReaction;

  affinity: {
    omega: number | null;
    precipitationAffinity: number | null;
    evidence: EvidenceTag[];
  };

  barrier: {
    interfacial: Term;
    wettingOrEpitaxy: Term;
    desolvation: Term;
    orderingOrReconstruction: Term;
    faceTopology: Term;
    poisoningOrStrain: Term;
    unresolved: string[];
  };

  access: {
    exposedArea: number;
    transportFactor: number | null;
    geometryPermitted: boolean;
    blockers: BlockerReceipt[];
    firstObservedBlocker: SurfaceSiteId | null;
  };

  propensity: number | null;
}
```

```typescript
interface BlockerReceipt {
  id: string;
  kind: 'coating' | 'cover' | 'collision' | 'transport' | 'chemistry' | 'other';
  source: SurfaceSiteId | CellAddress | EvidenceTag;
  affectedTerm: string;
  effect: 'denies-admission' | 'reduces-propensity' | 'changes-allocation';
  evidence: EvidenceTag[];
  removalAloneSufficient: boolean | null;
}
```

Every term must carry an evidence status such as `measured`, `literature-calibrated`, `simulator-proxy`, `fixture-only`, or `unresolved`. Unknown physics should remain visible as unknown; it should not become an unexplained zero or bonus.

`firstObservedBlocker` is evaluation testimony only. It may be useful for replay and short-circuit diagnostics, but it is not allowed to stand in for the complete blocker set. A blocker receipt should identify the physical cause, its evidence, the gate or propensity term it changed, and whether removing it alone would alter the outcome.

### Resolution loop

For one local chemistry cell and one pulse or reaction interval:

1. Enumerate exposed surface sites.
2. Enumerate mineral reactions with `Ω > 1` or an explicit transformation route.
3. Form every chemically and geometrically eligible mineral–surface encounter.
4. Calculate event propensities from the available barrier terms and local transport.
5. Resolve events against finite reagent inventory:
   - deterministic canonical ordering for exact unit fixtures; or
   - seeded stochastic reaction timing / weighted allocation for geological experiments.
6. Consume the exact stoichiometric reagents of accepted events.
7. Publish the new solid and its newly exposed faces.
8. Mark covered sites unavailable, preserve the support chain, retain the complete evidenced blocker set, and recalculate every affected affinity and propensity.
9. Continue until the interval ends, no event is eligible, or stock is exhausted.

A Gillespie-style race is a good future candidate: select event `e` with probability `a_e / Σa`, advance time from the total propensity, consume its reagents, and recalculate. It is stochastic but exactly replayable from a declared seed. The first experiment does not need to commit to that scheduler; it does need to keep the event schema capable of representing one.

## Audit: what the Vugg Simulator already models

This audit compares the proposal with the current canonical Vugg Simulator implementation as inspected on 2026-12-21. It is a reuse map, not a criticism and not a claim that every model is scientifically calibrated.

| Capability | Current Vugg status | Reuse in Causal Solid |
|---|---|---|
| Mineral supersaturation and hard gates | **Implemented, uneven fidelity.** Mineral engines expose `sigma_crit`, temperature, pH, redox, and composition gates; selected families use activity/Ksp models. | Import as candidate-generation and affinity proxies with provenance. Do not call every `sigma` a thermodynamic `Ω`. |
| Initiative | **Implemented as a simulator score.** `js/43-initiative.ts` combines sigma, temperature, categorical surface energy, shared-species competition, and cascade-ripple modifiers. | Useful baseline and regression oracle; not yet a physical event rate. Export both the aggregate and its component trace, but never apply the aggregate and the same surface-energy or competition terms again. |
| Finite shared-reagent competition | **Implemented.** `js/44-graduated-competition.ts` rations per-cell stoichiometric demand using initiative-weighted power-law / winner-takes-most allocation and Liebig limitation. | Reuse the stoichiometric accounting and receipts. Treat the allocation law as a calibrated game proxy, not geology by default. |
| Local transport and depletion | **Substantially implemented.** The cavity voxel field supports 3D diffusion, local depletion halos, feeders, and cell/ring chemistry. | Reuse as a transport/access input once cell identities map cleanly to surface sites. |
| Heterogeneous nucleation | **Partially implemented.** A substrate-discount table exists, but only a narrow executable registry changes production behavior. | Import only executable pair evidence; keep literature-only associations inactive. |
| Required precursors / transformations | **Implemented for selected routes.** Required substrates, dehydration, polymorph, replacement, and ordering mechanics exist in mineral-specific paths. | Represent as explicit reaction kinds, not generic precipitation bonuses. |
| Occlusion and films | **Partially implemented.** Enclosure, growth shadow, coatings, perturbing films, and clearance influence selected growth paths. | Convert authoritative receipts into hard access gates or site modifiers. |
| Pair-specific physical faces | **Not generally implemented.** A crystal-on-crystal child still inherits the host's physical wall attachment; the host relationship does not publish a general exposed-face site. | This is the principal Causal Solid gap addressed by the surface-site work. |
| Face topology / kink density | **Mostly not initiative-bearing.** Morphology code represents forms and some step/film behavior, but initiative remains per mineral within a chemistry cell. | Add only after site identity exists; begin with coarse site classes. |
| Ion desolvation | **Not a general mechanism.** Hydrated-mineral transformations are not the same thing as desolvation of growth units. | Leave unresolved until mineral/species evidence supports a kinetic term. |
| Full aqueous speciation / complex breakup | **Partial.** Carbonate and selected systems are richer; the explicit local conserved-state foundation still declares reactions and transport uncommissioned, and full ion activities are not universal. | Never infer available growth units from total elemental inventory without naming the proxy. |
| Surface charge / electrostatics | **Not a general surface model.** Bulk pH and redox gates exist. | Defer rather than invent a universal charge modifier. |
| Impurity poisoning and strain | **Special cases only.** Mg effects, growth films, solid-solution strain, and selected morphology paths exist, but no general barrier ledger. | Import named mechanisms only; do not generalize them silently. |
| Deterministic replay and testimony | **Strongly implemented.** Seeds, receipts, allocation testimony, and save identity are already first-class concerns. | Preserve this standard in every Causal Solid experiment. |

### Important interpretation

The Vugg Simulator already contains much of the **gameplay vocabulary** of initiative: local saturation proxies, temperature windows, surface-energy classes, finite inventories, competition, transport, substrate preference, obstruction, and transformations.

What it does not yet provide is one generic physical object on which those ideas can meet:

> an exposed, independently owned solid–fluid surface site whose geometry, chemistry projection, support history, occupancy, and barrier ledger survive growth.

Causal Solid should not rebuild the Vugg Simulator's mineral library. It should provide the shared surface/event substrate that lets those existing models be tested without wall/crystal special-casing.

## Integration proposal

### 1. Publish a surface-site contract

Extend the current surface experiment into a reusable record:

```typescript
interface SurfaceSite {
  id: SurfaceSiteId;
  physicalOpportunity: SurfaceOpportunityId;
  owner: SolidId | 'wall';
  supportChain: SupportRef[];
  faceFrame: { point: Vec3; normal: Vec3; tangentU: Vec3; tangentV: Vec3 };
  exposedPatch: BoundedPatch;
  exposedArea: number;
  representation: { fragments: FragmentRef[]; totalMeasure: number; refinement: string };
  chemistryCell: CellAddress;
  occupancy: 'open' | 'covered' | 'blocked' | 'behind-wall';
  blocker: SurfaceSiteId | null;
  provenance: EvidenceTag[];
}
```

The chemistry cell is a projection, not the physical attachment. Several physical surfaces may legitimately read the same local broth without becoming the same surface.

Likewise, a representation fragment is not automatically a physical opportunity. Refinement may divide `exposedPatch` and its measure among several fragments while retaining one `physicalOpportunity`. Independent opportunity multiplicity must come from an explicit physical model—such as separated patches, evidenced defects, or a declared site-density law—not from the number of polygons used to observe the surface.

`representation.totalMeasure` is the conserved physical measure, not a fresh sum whose floating-point drift is allowed to alter allocation. If evidence-bearing refinement changes that measure or splits one opportunity into several, the trace must name the evidence and record the before/after opportunity identities.

### 2. Add a barrier ledger beside each candidate key fit

The existing experiment records `key_fit`, `reason`, and `blocker`. Split that into:

- **admission:** is this encounter chemically and geometrically possible?
- **propensity:** if admitted, how strongly does it compete during this interval?
- **allocation:** which finite packet or reagent quantity did it actually receive?
- **causal explanation:** which evidenced causes currently prevent or modify the event, independent of traversal order?
- **counterfactual repair:** what minimal change set would admit the event or change its allocation result?

A passed geometry check must not imply fast chemistry. A failed stock contest must not be mislabeled as a bad surface fit.

### 2a. Preserve unchanged outcomes with changing explanations

A companion MVT-200 control held the broth and a synthetic allocation draw constant while progressively revealing four greenockite coatings at one wall location. With no coating revealed, the wall received the packet. Once any coating was revealed, galena received it in every reported row, but the first reported obstruction changed from surface 8 to 11, then 21, then 32 as additional physical evidence entered the evaluated state.

| Coatings revealed | First obstruction | Packet recipient |
|---|---:|---|
| none | none | wall |
| 8 | 8 | galena |
| 8, 11 | 11 | galena |
| 8, 11, 21 | 21 | galena |
| 8, 11, 21, 32 | 32 | galena |

The companion experiment reported 96 passing evaluations across three geometric representations, both traversal orders, and every coating combination, while the existing nine shared-surface tests also remained green. It used frozen MVT geometry and synthetic allocation, so it validates the testimony architecture rather than geological calibration.

The control exposes two different queries:

1. **Why did this encounter not grow?** Return the evidenced causes active in the evaluated state, not merely the first branch taken by the evaluator.
2. **What would have needed to change for it to grow?** Return a minimal counterfactual change set under a declared model and frozen surrounding state.

For independent hard blockers, removing one blocker is not sufficient if another remains. The counterfactual query must therefore search for a sufficient repair set rather than report the nearest or first obstruction. If several minimal repair sets exist, preserve all of them or apply a declared canonical ordering; do not imply uniqueness.

### 3. Build a narrow Vugg adapter

Do not port the whole simulator. Export a frozen encounter packet from one Vugg state:

- local temperature and chemistry proxy;
- candidate mineral and stoichiometric debit;
- current Vugg `sigma` and gate evidence;
- initiative modifier trace;
- executable substrate relationship, if any;
- enclosure/film/transport receipts;
- a modifier-accounting trace that states which Vugg terms are already included in the aggregate initiative score and where, if anywhere, each term maps into the Causal Solid barrier ledger;
- explicit list of unmodeled barrier terms.

Causal Solid then resolves the same packet on independently owned surfaces and returns an event trace. The adapter makes disagreements inspectable instead of silently replacing one model with another. The Vugg aggregate score may be used as a frozen comparison oracle, or its components may be translated once into Causal Solid terms; it must not be used as an input and then supplemented by duplicate surface-energy or competition modifiers.

Aggregate equality is not proof of correct accounting. Two duplicated contributions can cancel—for example, applying `+1` surface energy and `-1` competition twice leaves the same final score. Each contribution therefore needs a stable term ID, source owner, signed value, application site, and application count. The adapter must verify the contribution multiset as well as the total.

## Required next experiment: the whole MVT-200 vugg

The toy shared-surface scene answered the unit question. The next test should operate on the full existing MVT-200 reconstruction: a 64 mm cube, 4,096 Hilbert nodes, 86 crystals across nine minerals.

### Fixture

1. Load the exact frozen MVT-200 specimen used by `experiments/hilbert-volume/`.
2. Preserve every reconstructed wall and crystal surface owner.
3. Choose at least one exposed wall site and one exposed crystal site that can admit the same unchanged synthetic reaction key.
4. Include obstructed, covered, and behind-wall controls from the actual specimen.
5. Apply one finite shared stock to all admitted encounters.
6. Publish accepted growth into the same surface representation.
7. Apply a second pulse and allow the newly exposed crystal faces to compete.

### Add a barrier ledger without pretending the fixture is geology

The first whole-vugg integration should use declared synthetic barrier values chosen to test the architecture:

- equal affinity, different surface barrier;
- different affinity, equal surface barrier;
- one excellent site versus many genuinely independent adequate sites;
- one unchanged site before and after representation-only subdivision;
- same surface and chemistry, different transport access;
- exact tie requiring a deterministic fixture rule.

Only after those controls pass should mineral-specific literature values be introduced.

## Acceptance tests

1. **Same key, different owner:** wall and crystal sites are evaluated through one code path.
2. **Best-doorway control:** lower barrier wins when all other terms are equal.
3. **Many-doorways control:** enough physically distinct moderate sites can collectively outrun one best site.
4. **Finite-stock closure:** no accepted events consume more of any species than the shared local inventory provides.
5. **Recalculation:** one accepted event changes the remaining candidates' affinities and propensities before the next event.
6. **Obstruction:** covered and behind-wall sites cannot bid; the exact blocker is recorded.
7. **Recursive publication:** a new solid's exposed face is eligible only after its birth event commits, never during the same pulse.
8. **Support ancestry:** every new solid preserves both material packet ancestry and physical support chain.
9. **Transport locality:** two surfaces sharing bulk chemistry but different access can resolve differently without changing their mineral identity.
10. **Replay:** identical state, configuration, and seed produce byte-identical event testimony.
11. **Unknowns remain unknown:** removing an unmodeled barrier term cannot silently become evidence that the term is zero.
12. **Vugg comparison:** the frozen adapter packet records whether Causal Solid matches or departs from the current Vugg initiative/allocation result and why.
13. **Subdivision must not manufacture competitors or numerical winners:** evaluate the same MVT-200 surfaces in at least three representation-only refinements. Preserve physical opportunity IDs and authoritative physical measure; aggregate initiative and the seeded winner must remain unchanged. As one regression fixture, a wall opportunity of initiative 4 split into four fragments must remain 4, not 16, and a galena opportunity of initiative 5 split into three fragments must remain 5, not 15. As a second fixture, two physically equal footprints whose derived fragment-area sums differ slightly must still resolve identically at an exact 50% allocation boundary by using the conserved measure and canonical boundary rule. A tolerance-only comparison does not pass if the winner changes.
14. **Single-count modifier accounting, including canceling errors:** every imported surface-energy and competition contribution has one declared owner and one stable contribution record in the adapter trace. Replaying a packet from raw Vugg components must compare the contribution multiset—not only the frozen aggregate. A regression fixture with `+1` surface energy and `-1` competition must fail if both are applied twice, even though the duplicated errors cancel and reproduce the correct final score.
15. **Unchanged outcome, changing causal explanation:** reproduce the nested-coating MVT-200 control across at least three representation-only refinements, both traversal orders, and every coating combination. The wall must receive the packet when no coating is evidenced; galena must remain the recipient for every nonempty blocking combination in the frozen fixture even as the evidenced cause changes. The complete blocker set and first-observed diagnostic may change only when the revealed physical evidence changes, and traversal order must not change the complete causal account.
16. **Counterfactual sufficiency:** for every rejected encounter, request the minimal physical change set needed to admit it under frozen broth and allocation state. Removing only one of several independently sufficient blockers must not be reported as enough. Applying a returned repair set must actually change admission or allocation as claimed; removing any member of a minimal set must make that set insufficient.

## Non-goals

This proposal does **not** claim:

- that the illustrative PbS experiment is a geological galena-growth model;
- that growth speed alone determines initiative;
- that a categorical surface-energy value is a measured nucleation barrier;
- that the display mesh is an atomic lattice;
- that every Vugg `sigma` is a thermodynamic saturation ratio;
- that one scheduler is already validated for natural mineral growth;
- or that Causal Solid should replace the Vugg Simulator.

## Recommendation

Begin implementation with the **surface-site contract, barrier ledger, and separate outcome/causal/counterfactual testimony**, then run the whole-vugg synthetic controls. Reuse Vugg's existing chemistry, competition, transport, and evidence machinery through a narrow adapter. Do not yet attempt a universal mineral-rate database.

The architectural principle is already clear:

> The broth does not choose a mineral in the abstract. Each exposed surface offers a particular doorway. Mineral initiative is the rate at which all eligible doorways can claim finite matter—and every successful claim rebuilds the doorway field for what happens next.
