# How much history does one node need?

**Causal Solid · Sparse replay · 16 December 2026**

A query for node 0 on a saved 1,024 × 1,024 plane replayed **nine applications at one address**. It recovered growth, dissolution and regrowth (`9 → 5 → 1 → 0`). Its neighbor recovered first growth (`9 → 0`). Each query opened the file independently and read **3,645 of 7,949 bytes**.

The one-time export checks the full source trace. Subsequent queries verify only the evidence they read against a separately supplied digest. The 256 sampled queries on the million-node plane reproduced the [previous answer digest and both commitments](../shared-events/million.json). All **1,064 sampled answers** across six specimens matched full replay.

[Reader](query.mjs) · [Tests](sparse.test.mjs) · [Raw measurements](measurements.json) · [Timed implementation](https://github.com/Syntaxswine/causal-solid/tree/570624b6725a9f36a66f0b07ed96c0f2612ccaa6/experiments/sparse-replay)

## Try the two saved specimens

Run from the repository root with Node.js v24.15.0. The [demo](demo.mjs) uses only built-in modules and the two included files. The first command prints four short answers. The next two show the full records for a regrown surface and an unsuccessful transfer.

```sh
node experiments/sparse-replay/demo.mjs
node experiments/sparse-replay/demo.mjs million 0 solid
node experiments/sparse-replay/demo.mjs denied 10 broth
```

Site indices start at zero and increase across each row. Use `million 1 solid` to compare first growth with regrowth, or `denied 1 broth` to compare a quiet node with node K.

## Two empty nodes and a missing record

In the [4 × 4 donor control](../interior-donor/README.md), G holds three units. C, F, H and K each request one. The intrinsic tie rule gives one each to C, F and H. K receives zero.

| Query | Broth answer | Evidence | Applications replayed |
| --- | --- | --- | ---: |
| B | `known_absence` | `known_inactivity` at this step | 1 |
| K | `known_absence` | `prevented_transfer` with a request, zero grant and three competitors | 2 |
| K with required data missing | `unavailable` | No supported activity or material conclusion | No answer |

The reader replayed K and G. It also checked the signed receipts at C, F and H. That makes five sites consulted. B had no interaction or demand. Both queries read the entire small file because all its event and map data fit in one block.

The original `why()` result is returned under `answer`. The separate `activity` list distinguishes each step's growth, dissolution, blocked reaction, transfer, denied transfer and known inactivity. Several outcomes can coexist in a step. A zero net change can still involve two transfers. A failed key still carries its original reason. Missing evidence returns no activity list.

## What the reader fetched

**Sites** counts distinct addresses consulted, including receipt checks. **Checked** counts distinct (step, site) pairs fetched. **Replayed** counts pairs whose local state was reconstructed from prior steps. All values are medians except the archive size and the 95th percentile of bytes read. The four-node median falls between two integer counts.

| Pattern | Side | Archive B | Read B | Read p95 B | Sites | Checked | Replayed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Four nodes | 2 | 1,687 | 1,687 | 1,687 | 3 | 7 | 5.5 |
| Denied | 4 | 936 | 936 | 936 | 1 | 1 | 1 |
| Broad | 512 | 27,678 | 9,718 | 9,718 | 1 | 8 | 8 |
| Fine | 512 | 61,568 | 18,952 | 20,104 | 80 | 273 | 187 |
| Regrowth | 512 | 4,916 | 3,364 | 3,364 | 1 | 9 | 9 |
| Regrowth | 1024 | 7,949 | 3,837 | 3,837 | 1 | 9 | 9 |

In the broad pattern, most sampled queries needed only the selected node's history. The fine pattern moves packets among many sites. Its median query consulted 80 addresses and replayed 187 applications. At most 100 addresses were consulted in this sample. This is an observation for eight steps, with no general bound on how far transport dependencies can spread.

On the million-node plane, node 0 read 1,565 bytes of metadata, 928 bytes of verification data and 1,152 bytes of event and mapping data. Across all sampled addresses the median total was 3,837 bytes, or 48.3% of the archive. Reusing a calculation across many nodes does not eliminate the cost of establishing which event applied.

## What one query verifies

1. **Export once.** The [exporter](export.mjs) takes a trusted local V8 snapshot and an independent original tip. It runs strict [shared-event replay](../shared-events/store.mjs), checking every rule decision and commitment. It writes a seekable copy with the model, headers, shared definitions and application maps. The numerical field can be recovered from the event inputs and deltas, so the copy omits the final field cache. It contains no precomputed query answers.
2. **Open with a trusted digest.** The [reader](read.mjs) checks the compressed manifest against a separately retained SHA-256 digest before decoding offsets. It reads groups of up to 16 block hashes as needed. Each hash group and each 192-byte data block is checked against its expected position. The manifest binds the original simulation and mapping commitments. The new archive digest identifies a particular export and must come from a trusted source.
3. **Follow a node through time.** Each application still follows the previous step at the same intrinsic address. The [ancestry query](../layouts/why.mjs) can read one local decision at a time. Arrivals lead back to earlier donor histories. A denied incoming request in a broth query also leads to its donor. Reconstruction checks the paired input against its predecessor, nonzero requests against reciprocal receipts and post-reaction stock differences, and outgoing grants against donor apportionment.
4. **Stop at the evidence boundary.** A missing file, wrong digest, incomplete length or damaged required block yields `unavailable`. An unrelated same-length modification can remain unseen. Tests demonstrate both outcomes. The query relies on the original strict export for completeness and global balance. It makes no claim to have reverified untouched bytes or rerun the whole simulation.

## Timing and reproduction

The [benchmark](benchmark.mjs) ran on Windows x64 with Node.js v24.15.0. All timing columns are milliseconds. **Export** is one conversion including source read, strict verification and archive write. **Full open** is the median of three original snapshot reads, strict loads and solid queries at site 0. **Sparse** measures independent opens of the already exported file, local verification and a query. These operations provide different verification scopes. An already loaded store can also answer queries in memory.

| Pattern | Side | Source B | Export ms | Full open ms | Sparse median ms | Sparse p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Four nodes | 2 | 4,142 | 3.03 | 1.25 | 0.446 | 0.578 |
| Denied | 4 | 1,637 | 1.99 | 0.76 | 0.281 | 0.352 |
| Broad | 512 | 28,201 | 480.52 | 433.86 | 0.474 | 0.616 |
| Fine | 512 | 2,154,132 | 694.18 | 731.67 | 1.376 | 2.412 |
| Regrowth | 512 | 9,577 | 458.56 | 430.38 | 0.346 | 0.511 |
| Regrowth | 1024 | 12,137 | 1695.39 | 1711.48 | 0.351 | 0.531 |

Each sparse query starts with empty application caches. The OS may cache file contents. Counts cover bytes returned by positioned reads, including proofs and metadata. They exclude the externally supplied 32-byte digest and filesystem overhead. Physical disk traffic can differ. Original V8 sizes may vary with the runtime.

Each sample covers both phases at up to 128 addresses in the same deterministic sequence as the shared-event benchmark. Tests additionally compare both phases for every address at every saved prefix on the small planes, including a zero-step trace. They force short reads, check the byte counters, and exercise corrupted records, incorrect tips and missing evidence.

```sh
node --test
node --expose-gc experiments/sparse-replay/benchmark.mjs
node experiments/sparse-replay/fixture.mjs specimen.csr mixed 1024
```

The last command creates a new file and prints its digest under `pin`. Keep that value separately. Use it with `node experiments/sparse-replay/query.mjs specimen.csr PIN 0 solid`, substituting the printed digest for `PIN`.

This experiment keeps complete pages and fixed addresses. It changes the way a saved ledger is accessed. Remeshing, omitted applications, and physically validated mineral growth remain outside its scope.
