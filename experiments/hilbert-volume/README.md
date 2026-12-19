# A vug in 4,096 volumes

**Can a 16 × 16 × 16 Hilbert sequence carry both sides of a complicated crystal-lined wall?** In this specimen it can, if a node can hold several bounded plane patches. A single plane with one surface owner would lose information in at least 764 of the 1,076 occupied nodes.

![Section reconstructed from the fixed archive. Ivory identifies crystal bodies and satellites. Blue and teal identify wall and surface growth.](section.png)

[Host contact at the birth of barite #86](CONTACT.md) · [Measurements](measurements.json) · [Tests](volume.test.mjs)

## See it

Run these commands from the repository root with Node 24.15.0. The experiment has no package dependencies. The generated viewer runs offline in a current WebGL 2 browser.

```sh
node --test experiments/hilbert-volume/volume.test.mjs
node experiments/hilbert-volume/run.mjs runs/mvt
```

Open `runs/mvt/MVT-200.html`. Drag to orbit, shift-drag to pan and scroll to zoom. Click a surface to learn the owner and Hilbert rank. The section plane faces the camera. Use **Wall** and move the depth slider fully right to see the exterior. **Crystals** removes the wall. The behind-wall control restores the portions excluded by the cavity field. The neutral colours distinguish geometry roles. They do not attempt mineral optics.

Try **Isolate node** at H1999, then **Grid** and **Subdivide**. This 4 mm cube at (4, 10, 1) contains wall patches and geometry from 38 crystal IDs, including display satellites, coatings and enclosed pieces. Refinement produces 50 leaves there. **3D path** draws the base curve through all cell centres and accents the ranks around the current node. The viewer draws the fixed reconstruction with subdivision boundaries derived from the independently decoded refined archive. Node counts cover all pieces, even when a display filter hides some.

| Output | What it contains |
| --- | --- |
| `MVT-200.glb` | Full neutral mesh from the fixed decoder in metres. Wall and 86 numbered parent groups. Child meshes separate role and side of the wall. |
| `mvt-16.h16.gz` | Fixed base cells in Hilbert order, including empty records |
| `mvt-refined.h16.gz` | Same 4,096 base addresses with local octree subdivision |
| `measurements.json` | Source digest, counts, round-trip errors, archive digests and contact witnesses |
| `MVT-200.html` | Fixed archive, refinement guide and viewer in one file |

## Source and boundary

On 19 December 2026 the shipped [Vugg Simulator revision 1b8a9df](https://github.com/StonePhilosopher/vugg-simulator/tree/1b8a9dfadc57ec969d69b5081738cd9c2f081cde) ran the `mvt` scenario for **200 steps** with simulation seed **42** and scenario shape seed **3**. The simulator reported version 286. The capture used the shipped bundle with the simulator's headless harness, jsdom 29.1.1 and its bundled Three.js. Three captures of the world-space geometry had the same SHA-256.

The separate export ran `_agentHeadlessRun('mvt', {seed:42, steps:200})`, took the active wall provider from `_topoCavitySurfaceSource` and built the displayed pieces with `_topoSyncCrystalMeshes`. It applied each world transform and each instance transform. The simulator computed the wall on its own 48³ field before export. The 16³ grid is the subsequent representation.

- 86 undissolved records across nine minerals. The 197 crystal draw objects expand to 295 placed pieces, comprising 80 bodies, 111 satellites and 104 surface-growth pieces.
- One cavity wall of 44,368 triangles. Including all posed pieces there are 244,499 native triangles. Native positions and indices digest `e5242508364e4d692d63e4cf367ce1c9d56e167f31f1790851c1f440cf6f309b`.
- The export partitioned crystal triangles at the wall field's zero crossing, using its piecewise linear tetrahedral interpolation. Both sides are retained. Portions outside the sampled field count as behind the wall. The export omitted 8,116 degenerate or sub-10⁻¹² mm² fan triangles and checked each native triangle's area partition to 10⁻⁷ mm². The resulting reference has 314,209 triangles.
- 45 IDs reach the cavity side. All 41 wholly behind the field have an enclosure record. Reaching the cavity side does not establish exposure to fluid. Another crystal can cover the same place.

The reproducibility boundary here is the frozen [geometry input](specimen.soup.gz). It contains a UTF-8 JSON header, a newline and little-endian binary64 XYZ triples in millimetres, grouped by part as independent triangles. The header records the root cube and each part's owner, role, mineral label, piece index, wall side and triangle count. Causal Solid imports no simulator code. It performs no reaction, transport, history reconstruction or new growth in this experiment.

## How the sculpture is stored

The enclosing cube starts at (−28, −38, −29) mm and measures 64 mm per side. At four bits per axis one rank addresses a complete 4 mm volume. The [reader](geometry.mjs) uses the Skilling transpose convention with high bits in x, y, z order. Children of rank h occupy ranks 8h through 8h + 7 at the next level. Ranks are local to a level. Only physical coordinates establish neighbourhoods.

The [encoder](encode.mjs) clips each source triangle at every intersected cell boundary. A polygon lying entirely on a shared median has one owner on the positive side. A patch stores its dominant axis, plane equation `w = a·u + b·v + c` and the polygon in local (u, v) coordinates. This lets a node hold several overlapping or disjoint surfaces with separate owners. It retains the source-face ID for independent checks. Reconstruction uses the plane and polygon alone. A projection that loses winding or too much relative area in binary32 gets binary64 storage.

The decompressed archive begins with a JSON line, followed by little-endian records. The header contains 4,097 offsets into the payload. Each leaf stores a byte for level, a 32-bit rank and a 32-bit patch count. Each patch stores a 16-bit part, a 32-bit face ID, a flag byte, three plane coefficients and ordered (u, v) pairs. Bits 0–1 select the omitted axis, bits 2–6 give the point count and bit 7 selects binary64. No original vertex buffer is needed to open the archive.

## What subdivision changes

The optional heuristic splits for distinct owners, normals differing by more than 15° from the largest patch, or departure greater than 0.05 mm from that patch's plane. These thresholds are experimental. The rule does not fit an optimal plane or collapse the underlying polygons. A planar test can also miss disconnected regions, which is why the boundaries survive every test.

| Base census | Nodes |
| --- | ---: |
| No intersecting surface | 3,020 |
| Wall alone | 96 |
| Crystal geometry alone | 254 |
| Both wall and crystal geometry | 726 |

582 nodes contain at least two crystal IDs. The heuristic selects 764 nodes with multiple owners and 241 more with a single owner and varying geometry. The other 71 occupied nodes pass this particular plane check.

| Measured representation | Fixed | Locally refined |
| --- | ---: | ---: |
| Base addresses | 4,096 | 4,096 |
| Smallest side | 4 mm | 1 mm |
| Leaves including empty space | 4,096 | 39,747 |
| Plane patches | 397,175 | 678,590 |
| Triangles after fan reconstruction | 480,141 | 1,042,971 |
| Gzip bytes | 8,627,170 | 14,684,599 |
| Source faces recovered | 314,209 | 314,209 |

Two levels of refinement leave 14,271 of the 1 mm cells still failing the heuristic. Subdivision localizes a difficult interface. It cannot separate coincident owners by itself. More cuts increase storage here. Both versions also cost more than the 4,803,577-byte compressed reference.

The [independent comparison](verify.mjs) checks source identity, reconstructed corner distances to the source plane and edge half-spaces, per-face area and winding, address coverage and equality of the owner sets in every base cell. Maximum plane and edge errors were below 0.0000005 mm in both archives. Those figures describe numerical round trips against the frozen triangle soup, before conversion to binary32 for GLB or WebGL. They say nothing about the physical accuracy of the simulator.

The output preserves intersecting surface meshes. It does not join them into a watertight printable solid, remove all interpenetrations or establish which facets are eligible for new growth. A useful next test would give one exposed face and one buried face of the same host to a single growth rule and require it to return the selected surface ID and contact point.
