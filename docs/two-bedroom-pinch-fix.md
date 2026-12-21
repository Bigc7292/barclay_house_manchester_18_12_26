# Two-bedroom apartment Walk pinch

## Scope and cause

Reproduced from the regular Interiors navigation in the Typical Two Bed tour (Apts 02/03 share one viewer) and separately in the Lower Ground G.13 lounge. Lower Ground apartments share the second viewer. The previous Walk pinch always compared with the initial touch span: after hitting either field-of-view (FOV) limit, reversing the gesture did nothing until it crossed the original threshold.

Both Walk viewers now update perspective zoom from each previous/current pinch span and clamp to the existing 30–95° limits. The aim remains fixed during a pinch; tiny or invalid spans are ignored. Camera presets, room geometry, Maps and basement design are unchanged. Dollhouse Orbit retains stock Three.js controls; no Orbit runtime code changed.

## Verification

Chrome Android touch emulation (390×844, native browser pointer events via CDP, SwiftShader), comparing base 2f488b9 with the candidate. This is not physical phone/tablet testing or a latency benchmark.

| Route | Baseline after 230→210 px reversal from the 30° stop | Candidate after same reversal |
| --- | --- | --- |
| Typical Two Bed Walk | 30° | 32.711°, aim unchanged |
| Lower Ground G.13 lounge Walk | 30° | 31.298° at first rendered sample, aim unchanged |

Typical Walk also reopened from the 95° stop to 82.701° on a 25→31 px span change. Lifting one finger let the remaining contact continue looking without changing zoom; cancellation did not leave a stale pinch. Dollhouse Orbit retained a fixed 45° FOV and pointer handoff. In a dedicated held-limit repeat, the rendered radius went from 1.200032 m to 1.389932 m on a symmetric 160→140 px reversal, with unchanged aim and about 0.4 mm of lateral travel. Cancellation held the last pose.

All 68 tests, type check and production build passed on the combined candidate.

## Rollback

Base 2f488b9; source commits 4a0afa0 (Typical plus shared helper/tests) and 17805bf (Lower Ground). Both viewer changes are packaged in one integrated pinch-only commit. Revert that commit to remove both fixes. Do not reset or roll back unrelated façade work.
