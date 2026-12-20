# Compiled exact keys: reuse proven arithmetic without skipping an encounter

**Status:** proposal for one bounded representation experiment

**Date:** 19 December 2026

**Layers changed:** compatibility and ledger evidence; no change to the physical rule

**Claim class:** invented computational method tested against an exact reference

## Question

Can Causal Solid solve the invariant parts of an incoming key once, reuse those
exact results while their dependencies remain unchanged, and reject an entire
region with a small replayable certificate—without changing any physical or
historical answer produced by the permanently fine reference?

The immediate witness is the stress experiment's expensive absence. A uniform
height-one plane faces a key whose targets alternate between zero and two. The
current interval bound is `[0, 2]`, so it contains one and forces subdivision
to every location, even though the exact target image `{0, 2}` proves that no
location can match.

The proposed experiment asks whether a compiled key can retain that exact
finite image and reject the whole plane once. It does **not** ask for a general
computer algebra system, a learned performance selector, or a geological
reaction model.

## Hypothesis

An encounter may establish its mathematical result every time without
repeating every mathematical operation every time.

Keep the complete source key and its provenance. Beside it, build a versioned
compiled form containing:

- a canonical expression graph;
- exact pre-solved values for subexpressions with unchanged dependencies;
- dependency sets and invalidation rules;
- exact regional summaries stronger than a single minimum/maximum interval;
- certificates for conclusions shared across a region.

The compiled lane may skip work only when a necessary condition proves the
same result as the full evaluator. A prediction, tolerance, approximate index,
or stale cache may never suppress a possible encounter.

## Source key and compiled key

The source and compiled forms serve different purposes.

```text
source_key = {
  rule_id,
  rule_version,
  source_encoding,
  parameters,
  evidence_class
}

compiled_key = {
  compiler_id,
  compiler_version,
  source_key_hash,
  expression_root,
  expression_nodes,
  dependency_schema
}
```

The source key remains the authoritative statement of what was offered to the
surface. Two differently sourced keys do not become the same historical input
merely because they compile to a shared mathematical subexpression.

The compiled graph is derived evidence. It may share one immutable node among
many keys, regions, or pulses. Every application still points back to the
particular source key that caused the encounter.

## Dependency classes

For the first experiment, classify every compiled node explicitly:

| Class | Examples | Invalidated by |
| --- | --- | --- |
| Rule constant | operator, integer arithmetic, stoichiometric constants | rule or compiler version |
| Key constant | kind, tile width, scale, focus, offset, signed drive | source key change |
| Root constant | specimen frame, root extent, intrinsic address transform | root or address version |
| Region state | uniform height, broth amount, phase summary | a state change in that region |
| Pulse state | pre-state commitment, step order | next pulse or altered pre-state |
| Address state | exact target, local inventory, local exposure | the named address or dependency |

A cached answer is valid only when every dependency named by its compiled node
has the same committed value and version.

## Compiled expression graph

Store unique expressions once in a content-addressed directed acyclic graph
rather than expanding the mathematics beside every location.

Each node should minimally record:

```text
expression_node = {
  id,                    // hash of typed operator, operands and version
  operator,
  operands,
  value_type,
  dependency_ids,
  exact_summary_kind
}
```

The first implementation needs only exact integer operators already present in
the keyed-plane experiments. It should reject unsupported operators rather
than silently approximate them.

The compiled result cache is separate:

```text
compiled_result = {
  expression_id,
  region_id,
  dependency_digest,
  exact_value_or_summary,
  certificate_hash
}
```

This separation permits many applications to reuse the same expression while
remaining sensitive to different state and provenance.

## Exact summaries

The current planner uses an interval `[lo, hi]`. Intervals are exact summaries,
but they can be too weak: membership in the interval does not establish
membership in the expression's actual image.

For this experiment, add one stronger summary:

```text
finite_image = sorted unique integer targets attained in the region
```

For aligned power-of-two tile keys:

- a region inside one tile has image `{value}`;
- a region crossing both tile classes has image `{0, scale}`;
- the compiler derives that image directly from the equation and aligned
  region, without evaluating every address.

Given uniform surface height `h`, the exact regional predicate is:

```text
h not in finite_image  => every address is predicate_mismatch
```

If `h` is in the finite image, the image alone cannot say which addresses
match. The planner must either use another exact proof or descend. A summary
that cannot decide must return `unknown`, never a guessed answer.

## Proof certificate

Every shared rejection should leave a compact certificate:

```text
certificate = {
  certificate_version,
  source_key_hash,
  compiled_expression_id,
  rule_version,
  root_and_address_version,
  pre_state_commitment,
  region,
  dependency_digest,
  summary: {kind: "finite_image", values: [0, 2]},
  tested_value: 1,
  conclusion: "predicate_mismatch",
  covered_addresses
}
```

The certificate establishes why the full gate could not succeed at any
covered address. It is not a physical event and must not become material
ancestry.

Bind its digest into a separate **execution-proof commitment**. Keep the
existing physical and historical commitment representation-independent so
the fine and compiled lanes can still agree exactly even though one records
millions of evaluations and the other records one proof.

## Proposed fixture

Create `experiments/compiled-key/` by reusing the connected-plane rules and
fine evaluator, without changing reaction, transport, packet selection,
publication, or replay semantics.

### Case A — expensive absence

1. Begin with a closed 256 x 256 plane, two named packets per location and
   height zero.
2. Apply one uniform key that grows the whole plane to height one.
3. Apply seven pulses of the existing one-cell tiled key with target image
   `{0, 2}` and positive drive.
4. The fine lane evaluates every address and finds no alignment.
5. The compiled lane proves once per valid region that one is absent from
   `{0, 2}`.

This is the primary witness. The count of physical matches is zero in both
lanes. Only the method of establishing that result differs.

### Case B — tempting near miss

Repeat with target image `{0, 1}`. Height one is present in the image. The
compiled lane must not reject the root and must refine or otherwise prove the
exact matching subset.

### Case C — source provenance

Supply two source keys with distinct source encodings that compile to the same
finite-image expression. They may share compiled nodes, but their encounter
records and source-key commitments must remain distinguishable.

### Case D — invalidation

After a cached rejection, independently alter each relevant dependency:

- one region's height;
- tile width or scale;
- signed drive;
- rule version;
- root/address version;
- pre-state commitment.

The old cached result must be rejected before execution. Altering an unrelated
region should preserve reuse where the dependency graph proves independence.

## Execution lanes

### Fine reference

- Evaluate the exact target at every address.
- Call the unchanged reaction gate at every address.
- Use the existing transport, packet, receipt and commitment rules.
- Do not read compiled summaries or cached results.

### Compiled exact lane

- Parse and validate the source key.
- Compile or retrieve its typed expression graph.
- Reuse only results whose dependency digest still matches.
- Ask exact regional summaries for a proof.
- Descend to finer regions or exact address evaluation whenever the proof
  returns `unknown`.
- Call the same reaction gate for every surviving exact decision.
- Publish the same per-address encounter outcomes as the fine lane.

The compiled lane may choose less work. It may not choose different physics.

## Observable results

Record, separately for cold compilation and warm reuse:

- source key bytes;
- compiled graph bytes and unique node count;
- result-cache bytes;
- certificate bytes;
- compile time;
- planning/proof time;
- exact target evaluations;
- reaction-gate calls;
- cache hits, misses and invalidations;
- reaction, transport, recording and total time;
- peak process memory;
- replay and certificate-verification time.

Performance has no pass threshold. Increased storage or a slowdown is a valid
result. The important first result is whether exact reuse is possible without
changing the answer.

## Verification

The proposal passes only if all of the following hold.

1. **Per-address equivalence.** After every pulse, both lanes agree on exact
   target, encounter reason, signed change, request and grant, phase amounts,
   packet membership, birth order and present cover.
2. **Commitment equivalence.** Physical and historical commitments match at
   every pulse. Execution-proof commitments are allowed to differ and are
   compared through their own verifier.
3. **Conservation.** Every existing component, charge, area, volume and packet
   ownership audit passes at both operator boundaries.
4. **Cold/warm equivalence.** An empty cache, a populated cache and a
   serialize/reopen/resume path produce identical committed results.
5. **Stale-proof rejection.** Every dependency mutation in Case D rejects the
   cached result before it can affect a decision.
6. **Traversal independence.** Reversed region, address and contact orders do
   not change any physical or historical result.
7. **Small exhaustive control.** On a 4 x 4 plane, compare all 65,536 binary
   target fields at surface heights zero, one and two. The compiled evaluator
   must agree with exact sampling on every alignment bit. Materialized fields
   may cost a full pass to compile; correctness does not imply a speedup.
8. **Tamper detection.** Altered expression IDs, dependency digests, summary
   values, covered regions or certificate conclusions fail verification.
9. **Independent anchor.** The earlier small object implementation remains an
   independent check for reaction, transport and packet semantics. The two
   optimized lanes sharing code is not sufficient evidence by itself.

## Rejected shortcuts

- **A learned selector that predicts no match.** It can create false negatives
  and offers no exact witness.
- **A Bloom filter or other approximate membership structure.** Unless its
  error direction is proven harmless for this use, it cannot suppress an
  encounter.
- **Caching by key identity alone.** The result also depends on committed
  state, rule, root and address semantics.
- **Treating interval containment as exact membership.** The expensive-absence
  case exists precisely because `[0, 2]` contains one while `{0, 2}` does not.
- **Committing the compiled plan as physical history.** Representation choices
  should not change the specimen's physical commitment.
- **Erasing source provenance during canonicalization.** Shared arithmetic is
  not shared authorship, evidence or historical input.
- **Retuning the rule to make the optimization look favorable.** Both lanes
  must run the unchanged invented rule.

## Limits

- The fixture uses exact bounded integers and one invented height gate. It says
  nothing yet about floating-point geochemistry, numerical tolerances,
  thermodynamic databases or stochastic kinetics.
- Finite-image summaries are useful only for expressions whose image can be
  derived compactly. An arbitrary sampled field may cost as much to summarize
  as to scan.
- Cache invalidation can cost more than recomputation under highly fragmented
  change. The experiment must report that honestly.
- A certificate proves equivalence under the declared operator and versions;
  it does not prove that the operator is geologically valid.
- The experiment does not choose a production archive format or a universal
  symbolic-reasoning engine.

## Intended disposition

Proceed only as `experiments/compiled-key/`, beside the existing stress test.
Do not replace the fine evaluator. The fine lane remains the oracle and should
continue to run exhaustively on small fixtures and as a sampled or scheduled
audit on larger work.

If the compiled lane passes, the result would establish a narrow but important
capability:

> Causal Solid can preserve the complete source key, reuse exact solved
> fragments while their dependencies remain committed, and record a compact
> proof that omitted work could not have changed the physical or historical
> outcome.

That would justify later experiments with richer exact summaries, algebraic
simplification, and dependency-aware incremental recomputation. It would not
yet justify heuristic skipping or a claim of geological acceleration.
