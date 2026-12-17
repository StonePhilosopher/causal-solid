# Where the key asks the surface to subdivide

**Causal Solid · Spatial keys · 16 December 2026**

Can an incoming equation show where a uniform surface needs finer inspection before any material reacts?

**Yes, for this invented height rule.** One flat node covers sixteen locations. The incoming equation rules out twelve of them in three whole squares. The planner opens the fourth square and finds the sole possible match at K. It can save that plan while all 32 mineral packets are still in their original broth.

[Planner](plan.mjs) · [Keys and controls](cases.mjs) · [Solver](plane.mjs) · [History reader](why.mjs) · [Fine reference](reference.mjs) · [Tests](spatial.test.mjs) · [Saved specimen](specimen.json)

## Try it

From the repository root with Node.js 24.15.0, run any of these commands. No packages or server are required.

```sh
node experiments/spatial-key/demo.mjs
node experiments/spatial-key/demo.mjs point K
node experiments/spatial-key/demo.mjs quiet K
node experiments/spatial-key/demo.mjs quiet L
node experiments/spatial-key/demo.mjs point --json
node --test experiments/spatial-key/spatial.test.mjs
node experiments/spatial-key/exhaustive.mjs
node experiments/spatial-key/viewer.mjs > spatial-key.html
```

Open `spatial-key.html`. With **Before** selected, move the focus from K to A. The fine square follows the key while the surface remains one node. Step through **Reaction** and **Transport**. Then try **Original diagonal**, **Drive off** and **Average the key**. The [viewer](viewer.mjs) contains 128 checked first pulses, one for each of eight controls at each focus. The [demo](demo.mjs) also follows the second pulse.

## Work it out by hand

Start with height zero and two dissolved packets at every location. All sixteen
locations can react. Coordinates start at (0, 0) at A and increase right and
down. For a focus at (u, v), the target is `(x − u)² + (y − v)²`. The signed
drive is +2. A zero difference between surface and target passes the height
test. Supply and drive still decide whether anything can happen.

```text
Address       Target for K (2, 2)     Planned regions
A B C D       8 5 4 5                  NW NW NE NE
E F G H       5 2 1 2                  NW NW NE NE
I J K L       4 1 0 1                  SW SW  K  L
M N O P       5 2 1 2                  SW SW  O  P
```

The table expands the equation for the reader. The solver receives only a
versioned equation, focus, offset and drive. The closest and farthest
coordinates on each axis give exact bounds for a square. The planner asks
for one root range, four quadrant ranges and four individual targets.

1. **Plan.** The root range [0, 8] contains the surface height. Split it. NW spans [2, 8], NE and SW each span [1, 5]. These three squares all miss. SE spans [0, 2], so split it into K, L, O and P. Seven regions now cover the plane.
2. **React.** K alone deposits `K.1` and `K.2`. Its broth falls to zero. The other fifteen addresses keep their two packets each.
3. **Transport.** The half-difference rule requests one packet from each of G, J, L and O. All four arrive at K. The first pulse ends with two solid and thirty dissolved packets. Only NW remains uniform in both phases, so the published cover has thirteen nodes.
4. **Apply a second key.** A uniform target of two with drive +1 requires no extra splits. K deposits `G.1`. Three dissolved packets remain at K against four unit requests. The intrinsic edge order awards one each to G, J and L. O retains its unfilled request and the reason. Seven nodes now describe the field.

The first layer at K explains why `G.1` arrived. Its material path starts in
G's broth, crosses G–K on pulse one and enters K's solid on pulse two. With
transport disabled the first plan has the same regions, but K's second
encounter reports `stock_exhausted` and `key_fit: false`.

The closed plane keeps area 16, volume 16, Ca 32, C 32, O 96 and charge 0.
Both operator boundaries check packet membership and phase counts. There is
one neutral species, so the charge check is trivial.

## What actually needs to stay fine?

| First key at K | Starting nodes | Planned regions | Locations that grew | Published nodes |
| --- | ---: | ---: | ---: | ---: |
| Point match | 1 | 7 | 1 | 13 |
| Original diagonal on a flat surface | 1 | 10 | 4 | 16 |
| Whole quadrant | 1 | 4 | 4 | 13 |
| Uniform match | 1 | 1 | 16 | 1 |
| Add one to the equation | 1 | 1 | 0 | 1 |
| Drive off | 1 | 7 | 0 | 1 |
| Ask for three at K and two elsewhere | 1 | 7 | 16 | 1 |
| Replace the equation by its mean of three | 1 | 1 | 0 | 1 |

**Original diagonal** reproduces the four zeros in the original overlay.
Subtract row heights 9, 7, 5, 3 from column targets 3, 5, 7, 9.

```text
−6 −4 −2  0     D
−4 −2  0 +2     G
−2  0 +2 +4     J
 0 +2 +4 +6     M
```

The viewer uses the magnitude of each difference as a target on a flat
surface. Only NE and SW can contain a zero. A second test builds the four
row heights as real layers, shifting both operands down by three to fit
the fixture's inventory. It recovers every signed difference. Both routes
grow at D, G, J and M. Only the zero test is equivalent here. The starting
solids and later broth distributions differ.

**Drive off** separates the resolution of an encounter from the resolution
of the present. K aligned and recorded `drive_blocked`. L recorded
`predicate_mismatch`. Both remain in `R@0` with no material edit. Only K
advances its latest aligned encounter. The physical node never had to die
and be recreated to preserve that difference.

**Stock limit** produces the same solid and packet ownership as uniform
growth. K records `stock_limited` while its neighbors record `permitted`.
The history commitments differ. **Averaging** loses the one valid match
entirely. **Moving** the second focus from K to A refines NW while keeping
all existing detail, taking the cover from 13 through 16 to 10.

## The decision rule

- Begin with the current physical squares. Each has uniform height and dissolved inventory per location. The plan reads those squares, time, state commitment and incoming key. It has no need for packet IDs, prior events or results of the coming reaction.
- Share a decision when target and drive are constant. With constant drive, a height strictly outside the target range also proves every location will miss. Preserve the exact input key for per-address questions. Otherwise descend to four children. All comparisons use intrinsic addresses.
- Bind the plan to its pre-state and key. `execute` rebuilds the plan before accepting a saved copy. Reaction chooses local packet IDs from the unchanged pre-state. Transport uses the resulting inventory and simultaneous donor limits from the [coupled experiment](../coupled/README.md).
- Merge aligned siblings only when both solid height and dissolved concentration agree. Preserve each packet's location and each deposited packet's birth step. Archive the key, plan, decisions, applications, transfers and published cover separately from the live quantities.

## Checks and limits

The permanently fine reference samples the equation directly, checks all
sixteen addresses and uses all 24 unit contacts with transport enabled. It
shares the existing integer apportionment rule. It derives the expected
cover separately. Comparisons include exact targets, reasons, applications,
ownership, balance, both kinds of ancestry and historical answers after
reload.

- 144 combinations of focus, offset and signed drive give identical region bounds and answers for the equation and its explicit samples. Their commitments distinguish the two source encodings.
- Ten cases across eight poses, four storage orders, four traversals and two contact orders give 2,560 runs. Each preserves its baseline commitments and state.
- Seed 20261216 exercises 128 four-pulse histories, or 8,192 post-pulse address comparisons. The tests include dissolution and uneven initial stock.
- [Exhaustive planner check](exhaustive.mjs) covers all 65,536 binary target patterns on the initial flat surface with constant drive +2. All 1,048,576 alignment bits agree. Each plan has the minimum number of uniform squares for that restricted problem. 38,416 patterns require all sixteen leaves. This check concerns planning alone.
- A detached archive gives the same next state and commitment. History reports `unavailable` until reconnected. Replay rejects stale plans and altered evidence. The [specimen](specimen.json) opens against the independently retained final commitment `9dadc302a6f1a8f832585a6cf00c5fe4dfd34274d7225ae3ffc93ef5cd2f3ef6`.

Bounds can force extra inspection. A height-one surface facing alternating
targets of zero and two opens all sixteen leaves and finds no match. Arbitrary
sampled keys require a full pass to build their ranges. Only the declared
distance equation has a direct range calculation here. Packet accounting,
the comparison grid and archive replay still use individual addresses.

This is a correctness test on a fixed 4 × 4 surface with two subdivision
levels. It establishes neither a speedup nor a physical mineral law. A
natural next test is a thin band that crosses several squares. Can a key
safely reject the regions on either side while retaining every match along
the band?
