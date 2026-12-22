# Independent local Building shader compile A/B
**Candidate:** a773c8426e8618d02b719ea0fd3abbf2e6734563, frozen Vite dist; no production or Maps testing. **GO isolated evidence, HOLD default/release pending reversed-order repeat.**

UTC 2026-12-22 18:28:38.993; private fresh Chrome profile sequential OFF then ON; same laptop Intel Iris Xe ANGLE Direct3D11, 1360x850 DPR1, memory 16 GB, fine pointer, visible and not saveData. Loopback Python static server; external HTTPS blocked; no credentials used. Same path `?space=building&preset=front&tod=noon&exteriorPerf=1`, only ON appends `&buildingCompile=1`. Cold HTTP profiles do not prove cold driver shader cache. One actual case each and no repeated retry.

| Metric (ms unless specified) | OFF | ON |
|---|---:|---:|
| Route committed | 477.1 | 766.5 |
| Renderer setup ready | 2160.4 | 2384.7 |
| Stage verified | 2708.7 | 3176.9 |
| Model parse ready | 3068.6 | 3560.8 |
| Overlays ready | 3834.3 | 4347.1 |
| Scene finish ready (before optional compile) | 3870.5 | 4381.1 |
| Compile start/end | absent | 4384.4 / 7524.5 |
| Scene ready for draw | 3871.0 | 7524.7 |
| First render start | 3872.0 | 7529.1 |
| Actual first render submitted | 17800.3 | 8461.7 |
| Actual first render + two RAF | 17816.3 | 8479.1 |
| First render call duration | 13928.3 | 932.6 |
| Largest RAF gap | 13966.6 | 1616.6 |
| Largest observed Long Task | 13929 | 1479 |
| Long Task count | 10 | 12 |
| GLB/JSON/BIN resource requests | 11 | 11 |
| Encoded resource bytes | 23,787,780 | 23,787,780 |

The ON renderer reports KHR extension true and enabled true; completed outcome compiled (3.140 seconds). The first two-RAF marker improved 9.337 seconds (52.4%); longest RAF gap fell 88.4%. Transport unchanged. Both actual Building canvases reported externalLoad=2, externalReview=ready, reviewSpeed=ready. Submission timestamp is JS render call return, plus two RAF is a scheduling proxy, not GPU-completion timing. Long Tasks are buffered browser observer records. Real controls during compilation, mobile, interior return, and native Maps were deliberately not tested. No implication of physical-cellular or full responsiveness validation. Both have identical expected blocked external font and favicon404 diagnostics, no observed other errors. Browser closed.

## Visual analysis
Both full actual screen samples appear identical at same settled Front/Noon angle. 100/1,156,000 pixels changed (0.00865%): bbox x440–864/y405–518. Exactly 98 affected pixels form two vertical x440 glazing/trim edge lines (y405–448 and y464–517), plus 2 at x863–864/y518 lower edge. 92 pixels max channel >2, only 2 >10. Maximum R/G/B delta 27/26/22. The enlarged unaltered crop pair and x8 absolute RGB difference localize these to narrow geometric/raster edges, not broad stone or glazing material shifts; no visible new silhouette or missing architectural feature. This pattern is consistent with edge raster/occlusion variation, not proven underlying cause. Cannot claim exact pixel identity; no model changes were made for the test.

A fresh Chrome profile does not guarantee the underlying Windows GPU shader cache was cold. OFF before ON may influence results. Do not claim this as universal latency or causal proof; one reversed-order bounded pair can help distinguish order effects. No default/promotion until reviewed.

Artifacts: sanitized JSON contains allowlisted local resource paths, marks, viewport, counts, and Long Task durations; contact sheet is downscaled for inspection while crop is 2x nearest neighbor, with labeled amplified difference. No browser profiles, external request URLs, key/token values or original model assets included. No source edits, no production changes, no push.

# Reversed-order independent confirmation
UTC 2026-12-22 18:34:49.189; exact same candidate dist a773c8426e8618d02b719ea0fd3abbf2e6734563, loopback host and fresh sequential private profiles (Flag ON first, Flag OFF second). Same physical laptop Iris Xe hardware ANGLE Direct3D11, 1360x850 DPR1, fine pointer, visible, 16 GB deviceMemory. Same blocked external-network conditions, no user sign-in, native Maps or interior roundtrip. No repeated test or additional browser startup rescue.

| Metric (ms) | Pair 1 OFF first | Pair 1 ON second | Pair 2 ON first | Pair 2 OFF second |
|---|---:|---:|---:|---:|
| Route committed | 477.1 | 766.5 | 780.8 | 975.6 |
| Scene finish ready before compile | 3870.5 | 4381.1 | 4288.2 | 4389.7 |
| Compile start | absent | 4384.4 | 4293.3 | absent |
| Compile end | absent | 7524.5 | 7441.2 | absent |
| Compile duration | absent | 3140.1 | 3147.9 | absent |
| Scene ready for draw | 3871.0 | 7524.7 | 7441.4 | 4390.3 |
| First render start | 3872.0 | 7529.1 | 7453.0 | 4391.3 |
| Actual first render submitted | 17800.3 | 8461.7 | 8392.2 | 18949.1 |
| Actual +two RAF | 17816.3 | 8479.1 | 8403.2 | 18961.5 |
| First render call duration | 13928.3 | 932.6 | 939.2 | 14557.8 |
| Largest RAF gap | 13966.6 | 1616.6 | 1466.1 | 14600.1 |
| Largest observed Long Task | 13929 | 1479 | 1357 | 14559 |
| Long Task count | 10 | 12 | 12 | 11 |
| GLB/BIN/JSON requests | 11 | 11 | 11 | 11 |
| Encoded resource bytes | 23,787,780 | 23,787,780 | 23,787,780 | 23,787,780 |

Reversed ON first reports extension supported and enabled; compile outcome compiled. Pair 2 two-RAF latency improves 10.558 s (55.7%); maximum RAF gap improves 90.0%. Pair 1 two-RAF latency improved 9.337 s (52.4%). Two paired tests, opposite order, consistent with a substantial local hardware benefit independent of tested order; not universal, not statistical population proof. Initial GPU driver cache state cannot be fully controlled. Equal payload, all expected canvas ready markers. Both screenshots actual same-angle Front/Noon. Pair 2 full-screen RGB comparison: precisely **0 of 1,156,000 pixels differ**, max channel 0. Pair 1 had 100 localized edge pixels differing, no visual material shift.

**GO for guarded isolated candidate validation; broader interactions, default and production remain held pending appropriate functional/routing/device checks.** During-compile control response not independently measured; max RAF and Long Task do not guarantee every click responds instantly. No mobile/physical-cellular, Native Maps, repeated return or broad TOD/preset test. Only expected font external block and 2 favicon404 each. No further browser runs, browser closed. No code, assets, deployment or production edits.

Reverse pair artifacts: sanitized-compile-reverse-ab.json and compile-reverse-ab-contact-sheet.jpg, allowlisted local asset paths/metrics and reduced public UI screenshots only.
