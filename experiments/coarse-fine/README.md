# Across the boundary

**Causal Solid · Coarse–fine transport · 16 December 2026**

Can one coarse node supply two fine neighbors and preserve the same transfers and ancestry as a permanently fine grid?

**Yes, for this invented integer rule.** A parent holds eight packets at four locations. Two packets cross a face of length two. `K.1` goes to G and `L.1` goes to H. The two locations behind them keep their stock. The parent must split because one concentration no longer describes its contents.

An even stronger check left the parent total unchanged in two different ways.

| What happened | Before at K L O P | After at K L O P | Result |
| --- | --- | --- | --- |
| K sent one packet and L received one | 2 2 2 2 | 1 3 2 2 | Split |
| K sent two packets and K received two | 4 4 4 4 | 4 4 4 4 | Stay coarse and update packet ownership |

In the second case we deliberately swapped two packet identities after transport. **Every next request, grant and quantity still agreed. The wrong packet reached G.** A digest check rejected the substitution. Even a freshly computed digest could not make the altered ownership pass full replay.

[Geometry](faces.mjs) · [Transport](plane.mjs) · [Ancestry](why.mjs) · [Fine reference](reference.mjs) · [Tests](transport.test.mjs) · [Saved specimen](specimen.json)

## Run or explore

From the repository root with Node.js 24.15.0, run the [comparison](demo.mjs) or generate a [standalone viewer](viewer.mjs). No packages or server are required.

```sh
node experiments/coarse-fine/demo.mjs
node experiments/coarse-fine/demo.mjs denied K
node experiments/coarse-fine/demo.mjs reunion J
node --test experiments/coarse-fine/transport.test.mjs
node experiments/coarse-fine/viewer.mjs > coarse-fine-transport.html
```

Open the HTML file. Try **Opposing flows** and **Relay**. The arrows show actual transfers. A cross marks a denied request. Choose **Reunion**, step 2, and select J to follow one packet through the previous split. The viewer embeds the results of the six checked runs.

## The smallest change to the donor fixture

The [interior donor](../interior-donor/README.md) already had a closed square with four neighbors around G. Keep its 16 permanent locations. Allow just one 2 × 2 patch, Q, to coarsen. Its addresses are K, L, O and P. The display uses row order A through P.

```text
Locations       Pair before     Pair after
A B C D         1 1 1 1         1 1 1 1
E F G H         1 1 0 0         1 1 1 1
I J K L         1 1 2 2         1 1 1 1
M N O P         1 1 2 2         1 1 2 2
```

Q has one live field record with volume four, area four and broth amount eight. Each other live node has unit volume and area. The numbers in the diagrams are per unit volume. The whole plane keeps its 18 packets, area 16, volume 16, Ca 18, C 18, O 54 and charge zero. All material is a single neutral dissolved species. No solid changes in this test.

## Order of operations

1. **Find contacts.** Intersect live square bounds. Count positive shared lengths once, excluding corner touches. The face toward G and H comprises GK and HL. The perpendicular face comprises JK and NO. Each segment has length one. Coarse Q omits its four internal zero-gradient edges, giving 20 contacts compared with 24 on the fine grid.
2. **Request.** Read every concentration from one unchanged state. A unit segment requests `floor(abs(c₁ − c₂) / 2)` from the richer side. Concentration is amount divided by volume. It is an exact integer here. The two contacts on a length-two face each contribute once. A second request for the whole face would count it twice.
3. **Allocate.** Group by the intrinsic location touching the segment. K can have requests on both GK and JK. They draw from one K budget. Packets at the back of Q remain there. Use the existing proportional allocator with largest fractional remainder and intrinsic edge ID ties. Each receipt retains requested, granted and shortfall, including zero grants.
4. **Move.** After all grants are fixed, assign packet IDs in ascending order to edges in intrinsic order. Debit and credit once per granted ID. An arrival is eligible for spending on the next step. The current map from packet ID to location survives a split or merge.
5. **Repartition.** Apply the signed changes at their actual addresses. Use one live Q exactly when all four results agree. A structural change starts a new node lifetime and leaves packet paths intact. Conservation checks cover each packet, every component, charge, area and volume at each step.

The donor budget is local by design. Pooling all of Q would allow a packet to cross an internal distance without any recorded transfer. A well-mixed reservoir would require a different reference and an explicit mixing event.

## Six controls

| Case | Observation |
| --- | --- |
| `pair` | G and H each receive one packet from the location directly across the face. Q splits. |
| `level` | Q holds eight packets and G holds two. Their concentrations are equal and every request is zero. |
| `opposed` | `K.1` crosses to G and `H.4` crosses to L. The parent total stays eight. Q splits. |
| `denied` | G has three packets for four claims. K and L stay empty in the same Q. K reports a denied request and three competitors. L reports known inactivity. |
| `relay` | K sends `K.1` and `K.2` to J and receives `G.7` and `G.8` from G. Those arrivals travel back to G on step 2. Swapping `G.7` with `L.1` in an intentionally invalid state would send `G.8` and `K.3` instead. |
| `reunion` | G starts with eight packets. K receives two, causing a split. K then sends one to G and one to J. The four empty locations merge. J still traces `G.8` through `G → K → J`. |

In `reunion`, J also lost a competing claim on F. That refused request appears in its influence history. No packet from F appears in its material path. K has the successive owners `Q@0 → K@1 → Q@2`.

## Checks and limits

The permanent grid uses the existing dense transport routine, packet application and ancestry reader. The two implementations share the integer apportionment function. They compute geometry, requests, movement and ancestry separately. The comparison checks unit receipts, packet owners, material paths, influences and local exchanges. Every omitted internal edge must have zero demand in the reference.

- Each of six cases ran under eight square placements, four storage orders, four traversal orders and both directions of contact evaluation. All 1,536 combinations preserved their respective commitments and records.
- Another 128 seeded fields ran four steps apiece. All 8,192 post-transfer site answers agreed with the permanent grid and were recovered again from the final saved runs. Seed `20261216` fixes the sample.
- Dropped refusals, duplicate faces, incorrect lengths, altered grants or packet IDs and false structural changes fail verification. Computing from the trusted current state also works with old batches detached. Missing required evidence yields `unavailable`.

The [reunion specimen](specimen.json) regenerates with `node experiments/coarse-fine/demo.mjs reunion --json`. Its independently expected state digest is `cac5a20a23877c5ca0432bd9650b19bd8a4c37c9681f3e605efadf9ccc4ff6bb`. The digest covers the model, step, live fields, current packet locations and the head of the linked event history. Full opening re-executes the ledger. A history query authenticates the entire batch chain in this small JSON format. The earlier [sparse file reader](../sparse-replay/README.md) is unchanged.

The result covers one coarsenable patch, one refinement level and immobile geometry. It establishes exact agreement for a transport-only update. It leaves reaction coupling, general adaptive meshes, physical diffusion and long-term tie bias open. Current packet locations are stored explicitly. No memory or speed advantage is claimed.
