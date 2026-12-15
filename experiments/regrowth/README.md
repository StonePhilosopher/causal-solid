# When the surface disappears

**Invented correctness fixture · 15 December 2026**

At step 9, two traces have the same solid, the same packet `A.1` and the same deposition date. Only one packet has been part of an earlier surface.

Run `node experiments/regrowth/fixture.mjs` from the repository root. The fixture uses the original four-site rules, unit measures, closed boundary, reaction before transport and no random input. Start with a single dissolved unit at A. The drive is `[1, 0, 0, 0, −1, 0, 0, 0, 1]`. A's arithmetic predicate aligns at steps 1, 5 and 9. The two runs differ only in whether the first growth is suppressed. Transport stays enabled. The largest possible stock difference is one, so the half-difference rule sends zero.

| Checkpoint | Hold first growth | Allow first growth |
| --- | --- | --- |
| Step 1 | Packet stays in solution | Packet grows on A |
| Step 5 | Never grown, no deposit to dissolve | Erased, packet back in solution |
| Step 9 | First growth, surface edits `9 → 0` | Regrowth, surface edits `9 → 5 → 1 → 0` |
| Remove first event | History unavailable | History unavailable |

The surface chain ends at substrate 0. In both runs `material_origin_event` is null at step 5 and 9 at step 9. The surviving layer starts at 9. The packet inside that layer has its own path through the earlier events.

The test compares a physical projection containing geometry, species, phase and packet membership. That projection agrees at both checkpoints. It cannot certify history. The full replay commitments also include the control setting, so their difference alone would be weak evidence. The assertions check the actual packet paths and surface parents after replay and reject a broken chain.

The [layout comparison](../layouts/README.md) repeats this distinction on one specimen, with neighboring patches taking the two paths under one common schedule.
