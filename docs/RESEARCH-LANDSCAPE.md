# Research landscape for Causal Solid

Date: 2026-12-13  
Status: initial literature map, not an exhaustive review

## Executive answer

The proposed system is not without precedent, but its parts are scattered across several mature fields:

1. **history- and lineage-aware CAD** can identify geometric elements by how they were derived;
2. **implicit, level-set, phase-field, and cellular models** can evolve solid interfaces through local mathematical rules;
3. **algorithmic self-assembly** treats crystal-like growth as local lock-and-key matching that can perform computation;
4. **provenance theory** supplies compact algebraic accounts of how outputs depend on inputs and processes;
5. **epitaxy and selective-area growth** provide real physical analogues for surface compatibility and gated nucleation;
6. **grammars and inverse procedural modeling** connect recursive generative rules with observable form.

The closest direct precursor found is Cascaval, Bodik, and Schulz's 2023 **lineage-based CAD referencing**: CAD programs generate geometry, fine-grained element lineage is given semantics, and queries select elements by their histories even through topology changes. The closest match to the **lock/key/click** mechanism is Winfree's **Tile Assembly Model**, where components attach to a growing assembly only when local labels and bond strengths satisfy a threshold.

The apparent open seam is their combination: a spatial material model in which local physical/informational compatibility generates geometry, while each durable feature retains compact, queryable causal lineage as part of the representation. No exact prior use of **causal solid** for that combination was found in targeted searches. That is encouraging, not proof of originality.

## Three classes of precedent

### 1. Geometry that genuinely retains or queries lineage

These are the strongest conceptual precedents.

#### Lineage-based CAD referencing

[A Lineage-Based Referencing DSL for Computer-Aided Design](https://dcascaval.github.io/lineage-based-cad-referencing-pldi23.pdf) treats modern CAD models as programs that produce geometry. It gives semantics to fine-grained element lineage and lets user-authored queries identify elements by their histories across changes in topology. This is remarkably close to the proposed contract:

```text
why(feature) -> lineage + generating operations
```

Its purpose is stable referencing and safe parametric editing, not material growth or environmental interaction. Yet its `from(...)` and `fromAll(...)` lineage queries are directly relevant to inherited faces, intersections, replacement fronts, and features produced jointly by multiple events.

#### Feature history and persistent naming

Bidarra, Nyirenda, and Bronsvoort's [feature-based solution to the persistent naming problem](https://graphics.tudelft.nl/~rafa/myPapers/jrnl-bidarra.CAD05.pdf) describes the familiar dual representation of a parametric history graph plus an evaluated boundary representation. It argues that references should attach to persistent feature-domain entities rather than fragile boundary-face identifiers.

Causal Solid has the same fundamental danger: a face may split, merge, disappear, or reappear after dissolution and remeshing. Stable world-space or mesh IDs will not preserve geological meaning. Lineage queries or persistent feature identities are a stronger basis.

#### W3C PROV and provenance graphs

The [W3C PROV model](https://www.w3.org/TR/prov-primer/) distinguishes **entities**, **activities**, and **agents**; activities use entities and generate new entities, while derivation, revision, responsibility, roles, and time remain explicit. It is not a geometry system, but its vocabulary maps cleanly onto material states, growth/dissolution events, environmental fields, and simulation rule versions.

[Provenance Semirings](https://dl.icdst.org/pdfs/files/b763fd21b18878fd8ccc39ce43053a2a.pdf) shows how symbolic polynomials over a commutative semiring can record how results depend on contributing inputs. Addition represents alternatives; multiplication represents joint contribution. This could give Causal Solid a compact algebra for questions such as:

- did either event suffice to make this feature?
- were both parent surfaces required?
- which input phases jointly produced this boundary?

James Cheney's [Causality and the Semantics of Provenance](https://arxiv.org/abs/1004.3241) is an important warning: a recorded derivation or dependency graph is not automatically a justified account of actual causation. A causal solid should distinguish **recorded lineage**, **counterfactual causal claims**, and **interpretation**.

### 2. Systems that generate form through local gated rules but usually forget lineage

These supply the growth engine, not the complete causal-solid representation.

#### Function representation (FRep)

Pasko and collaborators' [Function Representation literature](https://f-rep.org/frep/publications) represents solids and heterogeneous attributes with real-valued functions and constructive operations. FRep supports composition, sweeping, deformation, carving, and even **functionally based virtual embossing**—a direct mathematical neighbor of Professor's repoussé image.

FRep is a natural language for nested parenthetical geometry: operations compose into an expression tree and evaluation yields a solid. Standard FRep does not by itself preserve event-level material provenance for every resulting feature, but a provenance-annotated FRep is one of the strongest candidate architectures.

#### Level-set crystal growth

Russo and Smereka's [level-set method for faceted crystals](https://www.dmi.unict.it/~russo/ps/Russo/RuSm-SISC-00-faceted-35192.pdf) represents an evolving crystal surface as the zero level of a phase function and lets normal velocity depend on orientation, curvature, concentration, temperature, and related fields. It directly supports the imagined surface pushed outward by deposition and inward by dissolution.

Level sets handle merging, splitting, and perforation elegantly, but that elegance comes partly from discarding explicit surface identity. A separate lineage mechanism is therefore essential.

#### Phase-field crystal models

Elder and Grant's [phase-field crystal model](https://www.physics.mcgill.ca/~grant/Papers/PhysRevE_70_051605.pdf) uses a continuous periodic density field to represent crystal symmetry at interatomic length scales over diffusive times. It can model epitaxial growth, grain boundaries, elasticity, defects, cracks, and multiple orientations.

This is a powerful future physical layer for Causal Solid, but it is much heavier than the keyed-plane experiment and does not natively answer which discrete event generated a queried present feature.

#### Local cellular automata

Libbrecht's [physically derived cellular-automaton rules for faceted crystal growth](https://www.its.caltech.edu/~atomic/publist/automatarules5.pdf) combine local attachment kinetics with diffusion. The attachment coefficient can depend on temperature, supersaturation, surface structure, geometry, chemistry, and other factors. This is structurally close to:

```text
growth_rate = transport * attachment * compatibility
```

Cellular automata are ideal for the first experiment because neighborhoods are implicit and event IDs can be shared. They also expose a scientific boundary: ad hoc local rules can make convincing crystal-like forms without establishing physical validity.

#### Algorithmic self-assembly and the Tile Assembly Model

Winfree's [1998 thesis](https://thesis.caltech.edu/1866/1/winfree_thesis.pdf) asks whether crystallization can perform computation. In the Tile Assembly Model, square components carry labeled edges and attach to a growing assembly only when compatible local bonds meet a strength threshold. Time-space histories of computation can be embodied in the resulting tiling.

This is the closest mathematical precedent for:

> the vugg is the lock; the broth is the key; growth is the click.

It provides labeled compatibility, cooperative thresholds, seed-dependent growth, error analysis, and a direct bridge from Wang tiles to physical molecular assembly. It does not normally preserve a separate queryable event lineage because the final assembly itself is the computational record.

#### Programmable matter

Derakhshandeh and collaborators' [universal shape formation](https://cs.uni-paderborn.de/fileadmin-eim/informatik/fg/ti/Publications/Publikationen2016/SPAA2016-2.pdf) shows that particles using only local information and constant-size memory can collectively form shapes without global coordinates or unique IDs. This strongly supports the architectural instinct that each site need not remember the whole world.

Its particles are active computational agents rather than passive material sites, so this is an algorithmic neighbor rather than a physical model.

#### Developmental and graph grammars

Prusinkiewicz, Lindenmayer, and Hanan's [developmental plant models](https://algorithmicbotany.org/papers/developmental.sig1988.pdf) use parallel rewriting grammars to generate changing geometry over time. Relational growth grammars extend the idea from strings to graphs with arbitrary relations. This matches the vision of expanding parenthetical expressions and can express environment-sensitive development.

Unless instrumented, the grammar is the recipe, not a complete record of the particular realized run. Causal Solid needs both the rewriting rule and the actual event instance.

### 3. Physical precedents and productive analogies

#### Epitaxial matching and coincidence lattices

Real epitaxy is a lock/key-like interaction between lattices. Research on [crystallographically mismatched epitaxial interfaces](https://pubmed.ncbi.nlm.nih.gov/21797624/) uses coincidence-site lattices to balance residual strain against coincidence period. A methodological review of [epitaxy and two-dimensional lattice coincidence](https://pubs.rsc.org/en/content/articlehtml/2022/ce/d2ce00340f) emphasizes that geometric coincidence can be necessary without being sufficient: thermodynamics and kinetics still matter.

This is the correct scientific restraint for arithmetic epitaxy. A modular predicate may be an excellent invented information rule, but a real mineral claim requires energetic, structural, and transport support.

#### Selective-area and patterned-substrate growth

Khenner, Braun, and Mauk's [model of crystal growth on a patterned substrate](https://arxiv.org/abs/cond-mat/0110319) studies growth through exposed windows in a periodic mask. Nurminen, Kuronen, and Kaski's [kinetic Monte Carlo study](https://aaltodoc.aalto.fi/bitstreams/c7c32028-0c2f-46fc-bb22-256b7985a159/download) uses inhomogeneous surface energy to produce preferential nucleation and ordered island arrays.

These are genuine examples of a substrate spatially gating where growth may begin. Their gates are physical energy landscapes rather than abstract divisibility predicates.

#### Inverse procedural modeling

Guo and collaborators' [inverse procedural modeling by inferring L-systems](https://graphics.uni-konstanz.de/publikationen/Guo2020InverseProceduralModeling/index.html) recovers compact rewriting grammars from observed branching forms. This is relevant to the later **Crystal Cipher** problem: infer a hidden compatibility rule from the grown result.

The inverse problem will generally be non-identifiable—multiple rules may produce similar forms—so Causal Solid should preserve the authoritative event history while allowing visitors to infer and compare hypotheses.

## Exact-name search

Targeted searches did not find **causal solid** used for a history-bearing geometric or material representation. The phrase may exist in unindexed or unrelated work, and a literature search is not a trademark, patent, or priority search.

The term **causal geometry** is already used elsewhere, including an abstract framework for choosing scientific models, but not in the sense proposed here. Retaining **Causal Solid** appears reasonable while describing it precisely.

## Candidate formalisms for the keyed-plane prototype

### A. Semiring-annotated cellular automaton — recommended first

- sparse integer lattice with implicit neighborhoods;
- Boolean or weighted compatibility predicate;
- each accepted growth batch references one immutable event;
- each cell stores phase/object/event identifiers only;
- feature lineage combines through a small provenance semiring.

**Why first:** simplest end-to-end proof of local gating, compact lineage, translation invariance, and exact `why(cell)` queries.

### B. Provenance-annotated FRep

- the solid is a real-valued function;
- nested constructive operations form the parenthetical program;
- evaluation returns both field value and provenance expression;
- material/appearance attributes travel alongside geometry.

**Strength:** closest to “equations evaluated into geometry” and repoussé-like deformation.  
**Risk:** robust feature identity after blending and topology change remains difficult.

### C. Narrow-band level set plus event DAG

- signed-distance field owns geometry;
- computation occurs only near the active interface;
- deposition/dissolution velocity is multiplied by compatibility;
- event DAG records accepted interface changes and object-level relations.

**Strength:** natural growth, dissolution, merging, perforation.  
**Risk:** mapping a later smooth surface patch back to earlier interface events requires deliberate lineage transport.

### D. Graph grammar with embedded geometry

- nodes represent persistent material/object features;
- rewrite rules produce new nodes, relations, and spatial embeddings;
- the derivation graph is inherently explicit.

**Strength:** excellent causal readability and nested-rule expression.  
**Risk:** less natural for continuous surfaces, diffusion, and fine-grained erosion.

### E. Phase-field or phase-field-crystal model with provenance sampling

**Strength:** strongest route toward real crystallographic physics.  
**Risk:** excessive for the first milestone; extracting discrete, honest event lineage from continuous fields is an unsolved design problem rather than a free property.

## Recommended vocabulary

| Causal Solid term | Established neighboring vocabulary |
|---|---|
| causal solid | history-based solid model; provenance-aware geometry |
| lock signature | intrinsic site state; boundary condition; surface descriptor |
| broth key | environmental field; input symbol; tile/glue type |
| click | accepted transition; attachment event; generation activity |
| compatibility gate | attachment rule; predicate; energy/affinity term |
| shared event history | event DAG; provenance graph; derivation graph |
| why(feature) | lineage query; why-provenance; derivation query |
| multiple necessary parents | joint provenance; multiplicative provenance |
| alternative sufficient histories | alternative provenance; additive provenance |
| arithmetic epitaxy | invented modular site gating, inspired by coincidence lattices |
| intrinsic address | material/lattice coordinate; feature-relative coordinate |

Use **causal** only when the model records a justified causal relation. Use **lineage** or **provenance** for recorded derivation without counterfactual proof.

## What appears genuinely new

The following conjunction was not found as one established framework:

1. a solid whose geometry is evaluated from a time-ordered generative program;
2. local material changes gated by both physical fields and arbitrary mathematical compatibility predicates;
3. compact shared provenance attached to the resulting spatial features;
4. stable queries through growth, dissolution, collision, and topology change;
5. a readable surface from which a visitor can infer the hidden rule without replacing the authoritative lineage;
6. one architecture spanning physically grounded mineral growth and explicitly invented information mineralogy while keeping the claim classes separate.

Each component has strong precedent. The project opportunity lies in their integration and in the discipline of making the material result, event history, and interpretation mutually connected but non-identical.

## Cautious originality assessment

**Causal Solid currently looks like a novel synthesis with at least one potentially distinctive technical contribution: lineage-bearing evolving geometry with explicit compatibility gates.** The phrase itself also appears available in the searched literature.

This should not yet be described as a new scientific field or a proven original invention. Before any priority claim, the next review should include:

- broader scholarly database and citation-chain searching;
- patent and industrial CAD/kernel searches;
- review by researchers in geometric modeling, provenance, and algorithmic self-assembly;
- a formal statement of what queries and invariants existing systems cannot express;
- a working keyed-plane implementation demonstrating those differences.

## Immediate design consequences

1. Build the first prototype as a semiring-annotated cellular automaton.
2. Define intrinsic addresses independently of world translation.
3. Treat the authoritative event DAG as immutable and shared.
4. Separate lineage from causal interpretation in the schema.
5. Implement `why(cell)` before rendering sophistication.
6. Preserve failed or unavailable interactions distinctly from forbidden ones.
7. Compare the prototype against lineage-based CAD and aTAM explicitly rather than presenting it as arising without precedent.
