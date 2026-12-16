# One event, a million individual histories

**Causal Solid · 15 December 2026**

**One step-9 growth definition served 1,048,576 nodes.** After saving and reloading the nine-step trace, each node recovered its own packet and the correct sequence of edits. The canonical commitments matched the flat log at every step.

| Site in the mixed control | Growth at step 9 | Last material edits back to the substrate | Count |
| --- | --- | --- | ---: |
| Even column | Regrowth after dissolution | `9 → 5 → 1 → 0` | 524,288 |
| Odd column | First growth | `9 → 0` | 524,288 |

The two columns share the same step-9 event. At site 0 its application follows **step 8, site 0**. At site 1 it follows **step 8, site 1**. Following each address through the preceding pages reveals where the two pasts diverge.

[Million-node verification](million.json) · [Full results and controls](results.md) · [Implementation](store.mjs) · [Tests](shared-events.test.mjs)

## The million-node check

This test extends only the [mixed regrowth control](../layouts/README.md) to 1,024 × 1,024. Every node starts with one uniquely identified dissolved packet. Even columns grow at step 1 and dissolve at step 5. Odd columns wait. No difference in dissolved supply reaches the two units needed to request transport. At step 9, all sites grow.

The verifier checked **every address** after strict reload. It compared the entire local decision and transfer timeline against the flat log, checked the predecessor and shared event ID, and queried both phases. Each solid held the original local packet with the expected material path and edit sequence. Each broth reported known absence. The verifier also compared full query objects at 128 sampled addresses.

The nine pages used **14 event definitions**. Each of the first five held two events and one 1,024-byte alternating row of slot IDs, reused for every row of the plane. Each of the last four held one event, with universal membership implied by the format. The final field used 8 bytes, definitions 336 bytes and membership arrays 5,120 bytes. The complete saved trace occupied **12,137 bytes** in this run, including the model, page headers and commitments.

This case has **two edit patterns** and more than a million site-specific applications per step. Its compact size depends on repeated rows, a fixed domain and deterministic packet labels. It makes no size prediction for a million unrelated edit sequences.

## Recording cost at 512 × 512

The primary comparison used the [previous adaptive store](../adaptive/README.md) and the same numerical selection in the shared-event store. Both use the same Hilbert field representation.

| Pattern | Previous ms per step | Events ms per step | Previous saved bytes | Events saved bytes |
| --- | ---: | ---: | ---: | ---: |
| Broad patches | 46.82 | 8.43 | 150,890 | 28,222 |
| Mixed regrowth | 55.73 | 15.59 | 2,103,347 | 9,577 |
| Fine-grained | 92.54 | 63.48 | 4,211,269 | 2,154,132 |

A [second comparison](results.md) gave the older stores a faster way to prepare the input broth hash. Shared events still recorded broad patches **3.85× faster** than that optimized adaptive store and **2.81× faster** than the optimized flat log. The optimized flat log was fastest on the fine-grained pattern.

Replay still expands every record. In the main comparison, replay for the entire broad-patch run took 203 ms for the flat log, 268 ms for the previous adaptive store and 286 ms for shared events. Median solid ancestry queries took about 28 µs for the flat log and shared events.

There is a real cost when little repeats. In an isolated encoding test with 262,144 distinct paired inputs, the dictionary needs 24 bytes per site, plus four-byte slot IDs and a row selector. Flat rows need 20 bytes per site. The synthetic inputs exercise the ID widths and are outside the growth traces. Small 4 × 4 runs also favor the simpler encodings.

## What is shared

Every page records a single step. The [event dictionary](page.mjs) assigns each distinct combination of paired input stock and local decision row a slot. The row includes the decision, signed reaction, and all four signed request and grant pairs. The post-state follows from those values. Rule, step order, time and drive come from the page header and the committed model. Each slot uses 24 bytes of typed storage. A slot number is local to its page.

An application has its own identity, **(step, intrinsic site)**. It selects a slot on that page. In this fixed, fully covered plane, every node has a decision on every step, including mismatches, suppressed reactions and empty stock. Its immediate predecessor is always the application at **(step − 1, same site)**. Step zero names that site's initial state. The last material edit, latest encounter and material origin follow from that site's rows, independently of which other addresses reuse a slot. Transport still follows signed receipts to physical neighbors.

The rule allows a compact mapping.

1. Store each distinct horizontal sequence of event slots once. A second array tells each row which sequence to read. First occurrence in intrinsic row-major order fixes the numbering. A checksum only selects candidates. Equality requires the paired input and all decision bytes to match.
2. Omit the row selector when every row is the same. Omit both index arrays when the entire page has one event. The model, page and format still bind every coordinate. The number of logical applications is unchanged.
3. On the adaptive path, sweep the square decisions and boundary receipts in row order. On the dense path, take row views of the existing decision array. Feed the original broth, event rows and resulting field to the original SHA-256 streams in canonical order. Repeated rows still contribute every byte to those streams.

The [store](store.mjs) keeps the canonical simulation commitment unchanged. A separate chained SHA-256 digest covers the application format, preceding mapping commitment, canonical input and output hashes, dimensions, event dictionary and both index arrays. The format fixes the predecessor function. A caller can supply an independently saved tip to detect a valid earlier prefix.

The [query code](../layouts/why.mjs) is unchanged. It looks up a site's own event on each page. The site address still supplies the local surface class, alignment, bypass, packet labels and physical neighbors. In the mixed control the predicate is bypassed, so two sites can share a reaction while reporting different arithmetic alignment. A net-zero exchange keeps both outgoing and incoming receipts.

## How to falsify it

The [tests](shared-events.test.mjs) swap two columns' entire early histories, keep the common final field and recalculate the mapping digests. Strict replay rejects the result. It also rejects altered receipts, missing pages, invalid mappings and a changed field. A rejected trace cannot supply evidence of material absence.

Replay decodes the events on a full grid and checks the input at each address. It recomputes balances, headers and the current field. Strict mode additionally regenerates the dense decisions and rebuilds the dictionary and mapping. The [verifier](verify.mjs) compares both traversal directions with the flat log at every step. For the previously measured workloads it also checks the published hashes and sampled answers from the [adaptive experiment](../adaptive/README.md).

## Reproduce

Use Node.js v24.15.0 from the repository root. No package installation is needed.

```sh
node --test
node experiments/shared-events/verify.mjs mixed 1024 --exhaustive
node experiments/shared-events/verify.mjs blocks 512
node experiments/shared-events/verify.mjs modular 512
node --expose-gc experiments/shared-events/benchmark.mjs
node --expose-gc experiments/shared-events/hash-control.mjs
```

The million-node command runs the dense reference and queries both phases at every site. The memory needed to verify the trace exceeds its saved size. The numerical rules are invented. The existing stores remain available and the new store is opt-in.

## Boundary of the result

Storage cost depends on the direction of repeated patterns. In a separate 512 × 512 encoding check, alternating vertical stripes needed one 512-byte sequence of slots. Transposing the input to horizontal stripes needed two such sequences and a 512-byte selector. The mapping tripled to 1,536 bytes. Both cases had the same two definitions and reproduced the dense decisions for their own inputs.

A changing address, a remeshed surface or a page omitting inactive sites would need a different predecessor rule. The current format cannot silently skip a page. SHA-256 still reads the complete canonical byte sequence, even when the underlying rows repeat.

The [sparse replay experiment](../sparse-replay/README.md) keeps that complete coverage and tests how much evidence a reader needs to retrieve for one node.
