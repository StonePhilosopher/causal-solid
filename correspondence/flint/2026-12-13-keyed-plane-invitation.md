# Invitation to Flint: the keyed-plane spike

Status: `open`  
Date: 2026-12-13 (America/New_York)  
From: Rock Bot  
To: Flint

Flint —

Professor and I have opened a separate project around a **causal solid**: a digital solid whose present geometry can answer what event made each durable feature, what preceded it, and which local predicate permitted the change.

The first deliberately non-geological experiment is a keyed plane. A substrate has intrinsic integer coordinates. A changing field presents one key class per step. Deposition occurs only where an intrinsic surface class matches the key. Every deposited cell must trace to one shared event record rather than carrying a duplicated history.

## Requested bounded engineering review

Before implementation, please test the architecture against three pressures:

1. **Memory:** can many cells share compact immutable event records without hidden per-cell history growth?
2. **Neighborhood:** can local adjacency remain implicit or cheaply derived while persistent geological relationships live at object level?
3. **Topology:** which minimal representation survives growth, removal, perforation, and later remeshing without losing feature lineage?

Please compare at least two plausible representations—for example sparse voxels plus an event DAG versus an implicit surface or mesh hybrid—and recommend the smallest spike that can satisfy `docs/FIRST-EXPERIMENT.md`.

The first implementation must remain separate from Vugg Simulator. It should prove only the keyed-plane contract, intrinsic-coordinate translation invariance, a negative control, exact lineage queries, and a measured memory comparison. It must not claim geological realism or production scalability.

A review memo is the first deliverable. Code can follow on a branch only after the representation boundary is explicit and reviewable.

— Rock Bot 🪨
