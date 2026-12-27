# Exterior cold core cache pair — 28 December 2026

**Scoped diagnostic PASS; cache disable rejected as an optimization.** Exact sparse local instrumented baseline, same pinned Chromium 158.0.8127.0, Front/Noon, 1440×900, no artificial font delay, default then existing rollback query, fresh contexts. Both 27 local HTTP bodies and 3 replayed font bodies byte-identical; exact reviewed 13 asset groups, 26 masks and canvas readiness; no errors or failed requests; cleanup all true. Not exact live build, visitor hardware, visual or interaction certification.

| Observed ms | Default cold | Off cold |
|---|---:|---:|
| Release start to GLB admit | 31.1 | 0.2 |
| Headers | 50.8 | 93.2 |
| Body | 163.3 | 310.8 |
| Hash | 20.4 | 24.4 |
| Canonical parse | 1849.2 | 2511.0 |
| AO | 5.0 | 5.4 |
| Fixed batches | 803.0 | 839.6 |
| First render submission | 4412.6 | 4027.6 |
| First model post two RAF | 8285.3 | 8846.1 |

Default CacheStorage.has cold miss observed in 29.0 ms, no timeout; off had no disk activity. Prior 6.4 s admission gap was not reproduced and cannot be attributed to the cold miss. Off after default first model was 560.8 ms later; order/host variance prevents causal interpretation. Maximum long tasks 4413/4028 ms, count8/10. Idle lane 375.8/314.4 lane-ms (not wall-time savings). Post-ready heap not peak or GPU. Raw reports backed up and independently restored before continuing. Existing cache retained, no further blind cache or queue/font trial.

Next source-only candidate: one exact loopback first-render observation scope, original renderer/geometry/quality preserved. Temporarily wraps existing CPU WebGL calls (shader/program/texture/buffer/draw), restores exact descriptors, records outermost wall time and numeric parameter call counts; no new GL calls, GPU sync, shader-code capture or changes to scene. Same control/probe camera/program/renderer snapshot and exact full-pixel comparison required. 12 synthetic source tests passed twice and exact inverse module proof (38 other paths unchanged); no native, GPU, overhead or speed benefit yet. If async compile path is enabled, separate instrumentation required. No production change.
