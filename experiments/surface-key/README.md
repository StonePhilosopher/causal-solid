# One key, two surfaces

**Yes, in this geometric test.** A single broth supplies one cube on the vug wall and one on the exposed face of galena #5. After publication the same rule places a second cube on each new top face. The original attachment points are now covered.

![Two aligned local close-ups of the first pulse, with one lead-gray cube on each substrate](growth.png)

[Measured encounters and contacts](evidence.json) · [Admission and allocation](pulse.mjs) · [Geometry](geometry.mjs) · [Independent check](reference.mjs) · [Tests](surface.test.mjs)

## Run the experiment

From the repository root with Node 24.15.0, no external packages are required.

```sh
node --test experiments/surface-key/surface.test.mjs
node experiments/surface-key/run.mjs runs/surface-key
```

Open `runs/surface-key/one-key.html` in a WebGL 2 browser. Both local views have the same scale. Their round edges are crop boundaries. The darker points already on the wall come from the frozen specimen's anhydrite #56 display geometry.

Try **Before**, **Pulse 1** and **Pulse 2**. **Trace colors** distinguishes generations. **Show cuts** reveals actual polygon boundaries in the refined cover. Reduce the starting stock to one or turn off the drive. The viewer uses the computed outcomes for each combination.

The command also writes the two-pulse state and event record in `trace.json`, the controls in `controls.json` and the measurements in `evidence.json`. `growth.glb` is the full vug in metres with the four new crystals under IDs 87–90, corresponding to G1–G4. Hide the enclosing wall or use a section plane to inspect the interior. `growth.h16.gz` contains the corresponding fixed 16³ archive. The synthetic solids remain separate meshes with both sides of each shared interface preserved.

## Inputs and choices

The geometry comes from the [frozen MVT specimen](../hilbert-volume/README.md), at Vugg Simulator step 200, seed 42. These are two new Causal Solid pulses on that snapshot. The source simulator and its 86 crystal records are unchanged.

Galena is PbS and commonly forms cubes, as described in the [Handbook of Mineralogy entry for galena](https://www.handbookofmineralogy.org/pdfs/galena.pdf). We chose an ideal 0.48 mm cube for every new grain. An earlier geometric draft used a generic six-sided column. All published results here use the cubic rerun, including the square contact test and packet totals.

This is an invented growth rule. The initial key contains four neutral PbS equivalents, target 0 and drive +1. One packet pays for one cube. The size and stoichiometric counts have no molar calibration. The same [height decision](../coupled/plane.mjs) evaluates a unit slot on every addressed face. Height 0 means nothing has attached at that slot during this experiment. Neither the substrate name nor its mineral label chooses the growth rule.

## One pulse in order

1. **Locate.** Aim from the declared fluid point (0, 0, 0) mm at the incenter of each selected source triangle. Reconstruct the actual hit and local normal from the geometry being tested. Orient the normal toward the fluid point. A stable tangent basis sets the square's orientation.
2. **Check exposure.** Exclude pieces behind the cavity wall. Require a clear segment from the fluid point to the proposed contact center. Other faces of the same owner can obstruct that segment. All cavity-side display pieces can obstruct it.
3. **Check attachment.** Clip the bounded patches of this one intrinsic face to the square footprint. Require projected coverage within 10⁻⁵ of the full 0.2304 mm² and a maximum plane discrepancy of 10⁻⁵ mm. Reject another surface intersecting the proposed interior. A clear center alone is insufficient.
4. **Evaluate and allocate.** All probes read the same pre-pulse key and stock. Only a supported, unobstructed, aligned site with inventory and positive drive can receive a packet. Allocate in intrinsic face-ID order and take each packet once. A losing request records its shortfall. This deterministic tie rule can bias results and has no geological significance.
5. **Publish.** Add the accepted solids together. Split their faces across the live cover, retaining a single ID per physical face. The next pulse can address their top faces. The cover stays fixed within each lane. No new face can trigger another reaction during its own birth pulse.

## Observations

Six probes were chosen after examining the specimen. They exercise distinct cases and do not estimate the proportion of the vug available for growth.

| Surface | First encounter | Result |
| --- | --- | --- |
| Wall F022050 | Clear, full base | P1 becomes G1 |
| Galena #5 F070483 | Clear, full base | P2 becomes G2 |
| Wall F022567 | Greenockite #32 surface piece F245531 in the way | No request |
| Calcite #1 F048289 | Fluorite #2 F051577 in the way | No request |
| Galena #5 F073355 | Another face of #5, F070468, in the way | No request |
| Galena #5 F074054 | Behind the cavity wall | No request |

Removing coating pieces in a control makes F022567 eligible. Relabeling the open wall patch as a crystal leaves the proposed geometry unchanged. With a single packet the lower face ID F022050 receives it. F070483 records `stock_contested` with shortfall one and `key_fit: false`. An empty pool, zero drive and a mismatched target each prevent growth.

On pulse two, G1 and G2 block the two original attachment points. Their exposed tops accept P3 and P4. **G4's material comes from P4. Its support runs through G2 to galena #5.** The earlier ancestry of the frozen host is unavailable. The finite pool ends empty, with four Pb units, four S units and net charge zero in the four new solids. A further check on the top sites reports `stock_exhausted`.

| Contact | Uncut reference | Fixed grid | Refined grid |
| --- | ---: | ---: | ---: |
| Wall to G1 | 1 fragment | 1 | 4 |
| Galena #5 to G2 | 1 | 1 | 3 |
| G1 to G3 | 1 | 1 | 2 |
| G2 to G4 | 1 | 1 | 2 |

All three lanes agree on the discrete outcomes, packet assignments and support chains. Reversing probe and polygon order within a lane gives the same trace. Continuous coordinates are checked separately. The maximum displacement from the reference was below 0.0000003 mm. The independent check uses direct ray–triangle intersections and a separating-axis test against all 314,209 source triangles. It verifies all sixteen base corners and checks for penetration among the four new cubes.

## Limits

The fluid point is a boundary assumption. Three independent rays cross the wall once each. Straight-line access does not address winding paths through a pore network. The square must fit one source face, even if adjoining faces happen to be coplanar. Slot selection and the choice to admit only top faces on the next pulse are fixture decisions. The experiment does not infer lattice alignment, mineral-specific affinity, fluid transport, or nucleation kinetics from a display mesh.
