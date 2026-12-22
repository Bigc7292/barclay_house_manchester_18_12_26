# Independent local Building resume A/B — NO-GO for optimization

Exact candidate e912ff4510e82b241903535f4c1166451ed5661d, parent V3 9ac662089f5e04fe2293faa2e8f64c2cbc09d886. Frozen dist, local loopback only; private Chrome profiles sequential, 1360×850 DPR1, ANGLE Intel Iris Xe D3D11; actual platform deviceMemory16, fine pointer, saveData false, visible. Both actual Building canvas datasets externalReview=ready/reviewSpeed=ready/externalLoad=2. No hardware override. External HTTPS blocked by CDP; only expected Google Fonts block and two localhost favicon404 per run, no Google Maps calls or runtime exceptions recorded. No live changes.

Off run UTC start18:21:20.881. Cold + one completed roundtrip; second LowerGF screenshot took28.133s after click and subsequent CDP Runtime.evaluate timed out at 18s, so stopped and closed. Parent approved completing planned on half once, no off repeat; on run UTC18:23:16.199, lighter polling250ms vs100ms, no expensive intermediate interior screenshot, one roundtrip then closed. This is single measured pair with protocol difference and device load contention, not full causal/repeatability claim.

| Measured interval (ms) | Flag off | Flag on |
|---|---:|---:|
| Cold initial route commit | 457.5 | 478.7 |
| Cold source scene ready | 2520.4 | 2339.2 |
| Cold first model render submitted | 9185.8 | 9377.1 |
| Cold +2RAF | 9196.2 | 9390.4 |
| Cold max RAF interval | 6666.8 | 7066.8 |
| Building→LowerGF route commit | 14.4 | 16.0 |
| Building→LowerGF max RAF interval | 1883.3 | 1549.9 |
| LowerGF→Building route commit | 317.8 | 957.7 |
| Warm stage fetch start/verified | 315.0 / 525.8 | 955.0 / 2484.4 |
| Warm parse ready | 794.5 | 2639.6 |
| Warm AO applied | 799.6 | 2644.5 |
| Warm review overlays ready | 1673.6 | 2959.9 |
| Warm scene ready | 1679.1 | 2967.4 |
| Warm first model render submitted | 2592.8 | 3969.7 |
| Warm +2RAF | 2732.5 | 3977.7 |
| Warm max RAF interval | 916.4 | 999.9 |
| Cold actual Building response encoded bytes (11 requests) | 23787780 | 23787780 |
| Warm Building response encoded bytes (11 requests) | 0 | 0 |

Metrics: cold relative navigation performance clock; warm relative trusted header pointer dispatch time after obtaining page performance.now(); route committed actual app mark; first render submitted actual app marker (renderer.render returned, not GPU completion), +2RAF actual subsequent mark; RAF max from observer frames in interval. Warm stage fetch time includes browser scheduling/cache reads not network; both actual transferred zero Building bytes, 11 cached resources. No claim hardware memory exact; source guard ceiling 144MiB, marker does not report rejected estimate. Opt-in eligible true but `prepared-too-large` on leave and `prepared-miss {eligible:true}` on return; **no store/hit was observed**. Flag-on successfully fell back to original path, no visual/geometry regression: cold and first return screenshots pixel identical 0/1,156,000 changed pixels each, max channel difference 0.

One visible renderer canvas sample ids 1→2→3 across Building→LowerGF→Building in each case. Interior canvas2 removed and contextlost emitted upon return; Building canvas1 removed on leave, no contextlost observed in recorded observer window, renderer disposal source intent not actual driver memory proof. No fallback original asset/TTL expiry/mobile gate measured; no hit to evict; source unit tests are separate. No further browser attempts, no deploy. Evidence paths run-2026-12-22T18-21-20-881Z/qa.json, off-cold.png/off-return-1.png and run-2026-12-22T18-23-16-199Z/qa.json, on-cold.png/on-return-1.png. Raw profiles not for sharing.

**Recommendation:** no promotion or speed win. Candidate fails retention budget safely. Inspect actual unique retained CPU memory estimate and alias duplication before designing a smaller bounded asset/cache strategy, never lift cap merely to force a hit. Cold first renderer submission after scene-ready dominates ~6.7–7.0s; warm still ~0.9–1.0s, with extra route/cache scheduling burden. Investigate GPU/main thread startup and independently severe LowerGF transitions; avoid claiming transport speed solves these. Hardware released.
