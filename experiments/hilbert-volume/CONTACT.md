# Barite #86 on galena #5 at step 200

**Does a new crystal get a contact point on an exposed surface of its host?** This specimen provides a reproducible test for the game agent. The simulator already recognizes other crystals as substrates. Its rendered geometry leaves an open question about where that relationship is placed.

![The two primary display meshes with a perpendicular segment across the measured gap.](contact.png)

## Reproduce

1. Use [Vugg Simulator 1b8a9df](https://github.com/StonePhilosopher/vugg-simulator/tree/1b8a9dfadc57ec969d69b5081738cd9c2f081cde), version 286. Run `_agentHeadlessRun('mvt', {seed:42, steps:200})`. The scenario uses shape seed 3. Keep the terminal step.
2. Inspect `position`, `nucleation_step`, `enclosed_by` and `wall_state._resolveAnchor(crystal).position` on crystals #5 and #86. Trace the [host and anchor path](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/index.html#L77220-L77255) separately from the [display placement](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/index.html#L121095-L121132).
3. In the [offline sculpture](README.md#see-it), choose **#5 & #86 · Display contact**. Leave **Include behind-wall surfaces** checked. Toggle **Hide display satellites**. The camera looks across the shortest segment between the primary display surfaces. The two dots mark its endpoints when satellites are hidden.

## Observed

| ID | Mineral | Birth step | Recorded position | Enclosed by at step 200 |
| --- | --- | ---: | --- | --- |
| 3 | Sphalerite | 20 | vug wall | #5 |
| 5 | Galena | 20 | on sphalerite #3 | none |
| 6 | Barite | 21 | on sphalerite #3 | #3 |
| 86 | Barite | 200 | on galena #5 | none |

All four resolve to (−10.820089719, 2.347319195, −21.235689949) mm. Across the run, 59 of 86 records name another crystal in their position string. All 59 share their named host's resolved anchor. A shared anchor alone cannot tell us where the final surface lies. The renderer can also [move an enclosed guest](https://github.com/StonePhilosopher/vugg-simulator/blob/1b8a9dfadc57ec969d69b5081738cd9c2f081cde/index.html#L122051-L122067) after resolving its anchor. All 41 records wholly behind the wall field are among the 62 marked enclosed.

**Barite #86 was born on the captured step.** Neither it nor its named host #5 is marked enclosed. The main displayed bodies are separated by **0.480971378 mm**. A satellite of #86 crosses a triangle of #5's body. An intersection test that accepts any display piece would give a different answer from a body-only test.

The [geometric check](contact.mjs) uses the reference before Hilbert cuts. A vertex of face 311251 projects into the interior of face 72145. The two parallel support planes bound every vertex of the two main bodies on opposite sides, making this distance a lower bound attained by that pair of points. A separate edge crosses between satellite face 311665 and body face 72143. Face numbers are zero-based indices in [the exported specimen](specimen.soup.gz). The [measurement file](measurements.json) contains the coordinates.

## What to check in the game

The recorded length of #86 is **0.000550634 mm**. Its nominal display length is **2 mm**. The gap measures the displayed shapes only. The evidence does not establish a failed physical nucleation event.

At the birth of #86, ask which exposed patch of #5 the growth system selected and where the contact falls at simulation scale. Test whether the selected point belongs to #5, whether fluid can reach the outward side, and whether the new body's attachment survives display scaling. Repeat with satellites disabled. A useful control is an occluded patch on the same host. That separates a shared chemistry address, a physical attachment and an incidental visual intersection.
