# Entry font scheduling: reverse-order result and next bottleneck

27 December 2026. Existing main and rollback remain exact; no app or production deployment changes. On the same pinned local Chromium/software environment, exact baseline build and approved replay inputs were restored. One additional controlled synthetic CSS 1500 ms B→A pair was run in isolation, B independently backed up before A. Both loaded 27 exact HTTP bodies and identical 26 non-HTML resources, CSS and two font bodies and loaded font rows. No failed network requests. B full settled screenshot matched the exact hash from the previous A→B pair. A reached the first-model observer but the bounded full settled screenshot timed out, so screenshots are not paired; no visual parity acceptance for this reverse pair. Both cleaned up context, browser/server and no processes remain.

| Observed metric (ms unless specified) | Baseline A | Candidate B |
| --- | ---: | ---: |
| DCL observation | 2156.0 | 543.5 |
| First contentful paint | 2520 | 764 |
| Font ready observation | 14204.6 | 5367.3 |
| First model observation | 31950.1 | 28343.6 |
| Model-load-start to assets-ready | 12406.9 | 19632.0 |
| First render submit interval | 9798.7 | 6262.9 |
| Long tasks: count | 37 | 53 |
| Longest task | 9800 | 6265 |
| Sum of long tasks | 24154 | 20650 |
| Layout-shift sum to first model | 0.00357556 | 0.00364412 |

Earlier A→B pair had B model +5997.5 ms slower; reverse B→A observed B -3606.5 ms, with software variability, differing phase duration, and incomplete visual parity. Earlier request and settled raw pixel parity is not proof of this pair. **Reject rollout; keep existing font scheduling.** No causal or real-device speed claim. No further repetition without substantively new method/device.

Next source-only diagnostic: exact main `src/three/externalFirstReview.ts` uses at most two verified assets in fixed all-settled pairs. A freed lane may remain idle until its partner finishes. `src/three/exteriorRelease.ts` and `src/components/Exterior.tsx` currently expose coarse model/asset/render marks; measure actual per-asset fetch/bytes/hash/decode/lane occupancy and peak buffers first, preserving verified asset inputs and scene order. A separate rolling two-lane source prototype passed 9/9 synthetic tests twice after independent recovery (never more than two simultaneous loads, manifest output order, fail-closed admission, drain successful siblings exactly once on failure/abort). No actual integration or measured benefit. Only consider an isolated candidate if real baseline demonstrates substantial idle lane, then compare matched actual complete assets, exact protected geometry/material/pixels and trusted interaction, memory and cleanup. No blanket increased concurrency, cache or visual shortcuts.

Public main and rollback verified at `3f5dd08ac830286e5d63409162d0fbb9048a3948`; production `dpl_3od6CJXY41aMHzNZcU3CgpWs8dQ2` unchanged. Independent raw evidence and source archives preserved.
