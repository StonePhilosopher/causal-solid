# Connected-plane benchmark protocol

## Question

How much of the cost of a coupled step can a spatial key remove when the plane has millions of locations, every physical contact is real, and every packet has to keep its identity?

A successful run must be correct on every workload. A slowdown is a result. The test imposes no minimum speedup.

## Design

Keep both lanes on the same fixed, closed, power-of-two square. Each location begins with unit area, unit volume, zero solid and two named packets of one neutral mineral. All locations can react. The specimen has no seams between independent copies. A packet can keep crossing former patch boundaries on later pulses.

- **Grid.** Evaluate the target and reaction independently at every address. Inspect every east and south unit contact. Together those directions cover each undirected contact exactly once.
- **Adaptive.** Start from the maximal square cover of the current heights and broth amounts. For each physical square, bound the incoming target. Descend when the height may align with some targets and miss others. Make this whole plan before reaction. Apply the shared decision by row spans. Inspect east and south boundaries at unit resolution. All interior contacts in each planned square have zero gradient. Rebuild the physical cover after transport.
- **Common costs.** Both use dense addressable amounts, a fixed-width receipt for every address, explicit packet lists and the same recorder. The adaptive lane also reserves enough space to fall back to individual squares everywhere. The implementation measures sharing during computation. It makes no sparse-memory assumption.

The [planner](../spatial-key/plan.mjs) supplies the range predicate and squared-distance bounds. Both lanes call the same [reaction gate](../coupled/plane.mjs). Drive is constant across a given pulse. The dense lane evaluates each target directly. The adaptive lane evaluates one representative per accepted square. When bounds exclude the surface, all targets yield the same failed test.

A positive drive deposits at most the local supply. A negative drive releases the newest solid first, highest packet ID first within a layer. All transport requests read the same post-reaction state. A contact requests the integer part of half the absolute concentration difference. For overdraw, divide the stock proportionally using largest fractional remainder and intrinsic edge order to resolve ties. N, W, E, S is that order for the row-major square. Identity is independent of the order in which squares or faces were visited. Select the lowest available IDs in edge order. Finish all withdrawals before accepting any arrivals.

These are invented rules. The [macro solver](plane.mjs) and [transport code](transport.mjs) replace the small fixture's object graph and all-pairs contact search with typed arrays and direct face enumeration. The earlier solver remains a correctness anchor.

## Workloads

| Profile | Pulse sequence | What it tests |
| --- | --- | --- |
| `uniform` | Alternate growth by two at height zero and dissolution by two at height two | One decision, maximally active packet lists |
| `point` | Move a squared-distance key from the central crossing, alternating with growth by one at height two | Local change, transfers across quadrant boundaries, prior stock influencing later growth |
| `band` | Move the target `abs(x+y−c)` one cell per pair of pulses, alternating with dissolution at height two | A thin diagonal spanning many regions |
| `blocks` | Alternating zero and one targets on square tiles, followed by dissolution at height two | Matched area held at half the initial plane, adjustable feature width |
| `checker` | Same sequence with one-cell tiles | Maximum fragmentation and competing donor requests |
| `sampled` | Seeded binary target pixels followed by dissolution at height two | Cost of reading a new field and building an index for it |
| `straddle` | Grow once to height one, then alternate zero and two targets in space | A constant physical field and zero later matches despite bounds that contain one |
| `soak` | Repeat moving points, growth, diagonal bands, dissolution, random targets and zero drive for 256 pulses | Repeated redistribution, evolving ownership and accumulating evidence |

The exact [generator](keys.mjs) fixes all offsets, drives and seeds. For sampled keys both lanes materialize the pixels. The adaptive lane also builds a summed-area table. Timings include both costs. For the band the nearest and farthest possible signed sums over each square give the exact interval of absolute distances. A square that contains zero must open unless its target is constant or the surface rules out alignment.

The tile sweep varies side length from 1 to 128 on a 256 × 256 plane. The count of initially reacting addresses is identical across this sweep. Fragmentation changes both the number of checks and the subsequent physical transport. The `straddle` control isolates unnecessary inspection with no subsequent transfers.

## What counts as evidence

An ID is one plus twice its original row-major address plus a local ordinal of zero or one. Each site keeps a sorted fluid list and a newest-first solid stack. The [recorder](history.mjs) stores each key and a nine-byte receipt per location per pulse. One byte holds the signed change and encounter reason. Four two-byte words store requested and granted units for each direction. A nonzero request with a zero grant remains recoverable. The 8-bit request limit is enforced before writing. A request above 255 aborts the run.

The initial hash binds the root size, initial stock rule, boundary, geometry, packet policy and versioned operators. Each pulse links the prior commitment and key to all decision bytes, transfer words, both amount arrays, all packet list heads and links, and deposition steps. The chain deliberately omits representation-specific plan geometry. Work counts have separate digests. No traversal order enters either physical commitment.

Both verification runs check every ID, sorted lists, birth order, unique membership, each local amount and the global total after every pulse. Each neutral packet stands for one Ca, one C and three O. The total and charge follow immediately from exact packet conservation. A separate area and perimeter check counts expected exposed contacts. Replay reconstructs fields and assignments from receipts without calling the gate or allocator, verifies every commitment, then compares final fields and ownership. Missing or altered evidence fails verification.

The [tests](stress.test.mjs) cross-check all schedules against the original 4 × 4 solver, every aligned square in a 32 × 32 bounds check, and the specialized allocator against the [BigInt reference](../interior-donor/transport.mjs). A separate 32 × 32 packet-array simulation runs 32 mixed pulses with explicit edge lists and the earlier transport operator. It compares every request, grant, packet location and layer order. The large lanes share the reaction, allocation and recording laws, so agreement between them alone could miss a common error.

## Timing and memory

Run the suite in one Node.js process. For each configuration first execute a grid pass and a reversed adaptive pass with full audits and replay. Then take four fresh trials per lane, alternating which runs first. Request garbage collection before each trial. The stopwatch excludes initial allocation, the extra verification audits, forced collection and file output. Collections triggered inside a pulse count.

- **Solve time** includes materializing the key, planning, reaction, numerical transport, writing the per-site scratch results and rebuilding the adaptive cover.
- **Record time** includes copying receipts, assigning and transferring packet IDs, and linking the full state to its previous commitment.
- **Total time** measures both operations together. Each reported typical time is the median of four whole-trace mean milliseconds per pulse. Stage medians are independent and need not sum exactly. The raw file retains trial means, the nearest-rank 95th percentile of individual measured pulses, and the maximum. With 32 pulses in a short case, the tail estimate is descriptive.
- **Replay** lists one full in-memory reconstruction time from each verification pass. Both use the same reader. Treat these as diagnostics.
- **Memory** lists the actual fixed typed-array capacities and retained receipt payload separately. Temporary sample buffers, JavaScript objects, hash strings and runtime overhead are additional. RSS is sampled after each measured pulse. Its maximum includes the shared process and may miss short spikes. The allocation guard rejects oversized configurations before creating the plane.

The receipt layout prioritizes comparable, auditable work. It does not implement the earlier sparse archive or its query API. The benchmark does not time storage devices, a renderer, multi-core execution or a geological model.
