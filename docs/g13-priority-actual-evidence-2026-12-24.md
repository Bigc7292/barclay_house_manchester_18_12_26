# G.13 asset-queue priority: local paired-render evidence (2026-12-24)

## Scope and qualification

**Status: promising observed result; controlled repeat required; production HOLD.**

This is a local, same-build, one-pair test of an opt-in asset-queue prioritization. Tested exact integrated commit `32423de13a056ef683711ec317ea02da535757dd`, which contains the source candidate originally reviewed at `1cb002588d4df4fa6f57c9ad9fde4bb1316649bd`. Both arms served the same already-built `dist` using the same local Vite preview. Other experimental features were absent from both URLs. The sole route difference was `g13AssetPriorityReview=0` versus `1`.

- Entry: `/?space=lowergf&unit=g13&preset=g13_lounge&walk=1&mode=pro&tod=noon&model=project&g13AssetPriorityReview={0|1}`.
- Test order: off (0), then on (1), with separate fresh browser contexts in a single headless Chrome launch, 1360 × 850 viewport, DPR 1, service workers disabled.
- No external API, map, native-scene or paid requests were permitted. One external font request per arm was deliberately blocked. No runtime errors or local HTTP failures were recorded.
- Source and distribution verification: 144 expected model/texture paths were locked to unchanged Git blobs; all corresponding source and distribution file SHA-256 values matched. The actual per-request response status and decoded/transfer byte sizes were verified, not browser-response-body SHA-256.
- Main default-framebuffer draw and view-matrix instrumentation, resource timing, long tasks, and trusted pointer-click events were recorded. Terminal qualification required all 144 expected assets present and finished with HTTP 200, exact expected decoded sizes, no pending asset requests, at least 1.6 s quiet, two stable consecutive view matrices, ongoing draw progress, and the expected lounge/walk state. This is an observed terminal gate, not a direct renderer-completion callback.
- Evidence report SHA-256: `2b47a6fdad6abfb2e174aeaf06889711453ac02f205c3966dfbb22e36e1b7434`. Screenshots and raw report are not included in this repository.

## Measured observations (one ordered pair)

| Metric | Priority off | Priority on |
| --- | ---: | ---: |
| First main-framebuffer draw | 8.245 s | 2.629 s |
| Ready marker plus observed draw | 8.913 s | 3.014 s |
| First-ready screenshot completed | 11.042 s | 4.012 s |
| Last required asset response ended | 69.775 s | 13.419 s |
| Stable terminal gate reached | 87.691 s | 18.607 s |
| Terminal screenshot completed | 88.118 s | 20.292 s |
| Required complete HTTP 200 assets | 144/144 | 144/144 |
| Required asset decoded bytes | 45,867,610 | 45,867,610 |
| Required asset transfer bytes | 45,910,810 | 45,910,810 |
| Missing/mismatched/incomplete/unexpected assets at terminal | 0 | 0 |
| Pending asset requests at terminal | 0 | 0 |
| Pre-terminal long tasks | 32 | 28 |
| Total pre-terminal long task duration | 80,989 ms | 14,537 ms |
| Maximum pre-terminal long task duration | 19,006 ms | 4,667 ms |

All 144 per-path decoded and transfer sizes matched between arms. The observed stable-terminal time was about 79% shorter with priority on in this specific run.

### Trusted controls after terminal

Click centre was hit-tested, trusted pointer input recorded, and the expected route/walk state plus subsequent draw were observed. Numbers are observed click-to-route/draw latency, not instrumented input-to-paint, FPS or an animation-completion measurement.

| Action | Priority off | Priority on | Observed result |
| --- | ---: | ---: | --- |
| Next point → Kitchen (walk) | 67.6 ms | 105.4 ms | Both passed; candidate slower |
| Kitchen → Lounge (walk) | 48.7 ms | 255.8 ms | Both passed; candidate slower |
| Exit Walk → G.13 overview | 14,276.2 ms | 1,154.7 ms | Both passed; candidate faster |

### Terminal visual comparison

The captured terminal screenshots are 1360 × 850. The instrumented terminal view matrices are numerically identical (maximum absolute difference 0). Exact RGB comparison differs in 25,905 of 1,156,000 pixels (2.24%); only 4,456 pixels differ by more than 5 in any 8-bit channel. Mean absolute RGB error was 0.073 on a 0–255 scale. Changed pixels are confined to the glazing reflection bands on visual inspection, with changed-pixel bounds (485,265)–(1252,479); the other 97.76% of pixels are identical. No visible furnishing or HUD discrepancy was observed in the terminal comparison. This is not a photorealism judgment.

## Limitations and next reversible gate

The browser context was fresh per arm, but the fixed order means the second arm may have benefited from OS/file caches, shared browser-process/GPU state, shader caches, or differing background contention. The instrumentation itself records long tasks and intercepts draw calls; it is identical across arms but can affect absolute timing. The unusual difference is interesting, not causal proof. No production, network-delivered, physical-phone, FPS, or all-room performance claim is made. Two settled room-switch observations were slower in the candidate; they must not be concealed by the faster initial load or Exit Walk.

Before a release recommendation:

1. Repeat the same exact build in reverse order (1, then 0), with fresh contexts and the same asset identity, dimensions, route and terminal definition. Permit no external calls. Keep the raw evidence local.
2. Ensure the cross-arm camera check compares the second completed arm against the first, independent of the flag value. Keep all other acceptance checks identical.
3. If practical, repeat AB and BA, with independent browser launches, identical instrumentation, and recorded resource contention; compare medians, across orderings, for readiness, resource completion and controls. A one-pair order effect is not sufficient.
4. Require asset and visual parity and trusted control-state success on each arm. Investigate any recurring room-switch regression, and independently check real-device mobile input before considering promotion.
5. Keep the feature opt-in and retain the exact previously reviewed default path. No production deployment is made or implied by this record.
