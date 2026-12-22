# UTF-8 corrected performance-only Building candidate: independent local PASS
Exact corrected candidate **bc2e3e7d579f418c764586661179ee63459aab1e**, frozen dist, local loopback only. Public site remains verified old baseline 252c451. Neither this QA branch nor this run deploys or pushes. Prior post-promotion e805721/db49256 functional path and shader scheduling worked but corrupted 5 strings; root rolled back. This correction is independently verified on exact candidate.

## Source byte and visual proof
Python subprocess Git blob bytes decoded UTF-8 (strict), all non-ASCII lines from baseline 252c451 and corrected bc2e3e7 are identical (count 5):
- `Loading Barclay House\u2026` initial and retry (2 instances).
- `Manchester \xb7 M1 5NG`.
- `Project model \xb7 Roof heights provisional`.
- `Drag to rotate \xb7 Scroll or pinch to zoom`.

Both loading labels proven at exact source bytes; live loading/retry error paths were not intentionally triggered. Actual 3 settled screenshots Front/Entrance/Night all show three correct readable labels, no mojibake. Compared with prior local db49256 flag-ON actual same-view screenshots (1360x850 RGB):
| View | Changed pixels inside label regions | Changed pixels outside |
|---|---:|---:|
| Front Noon | 2676 | 0 |
| Warm Entrance Noon | 2666 | 0 |
| Warm Entrance Night | 2676 | 0 |
Label bands x0–399/y70–129 and x480–899/y730–774 contain every changed pixel; geometry, architecture, lighting and all non-label UI identical at pixel level across these sampled screenshots. Candidate actual correction restores prior baseline text appearance seen in live baseline screenshot; separate local A/B views match previous local DB candidate, not same-camera live Overview baseline. Contact sheet pair visually confirms no corruption.

## Actual local hardware check
2026-12-22T20:17:34.635Z, one fresh private Chrome desktop profile, 1360x850 DPR1, Intel Iris Xe ANGLE D3D11, 16GB reported memory, fine pointer, visible, no saveData. Default compile absent flag, exteriorPerf=1 instrumentation, actual Front Noon; all external HTTPS blocked. One bounded local case only, no retry. Compile desktop true, KHR extension true, enabled true, outcome compiled. Start1231.6ms/end1875.4ms, 643.8ms. First actual submission2068.6ms, +twoRAF2082.1ms, max RAF gap400ms and max recorded long task377ms. Prior comparison was different driver and browser timing; no universal improvement claim from this one case. Same four GLB/JSON/BIN resources 18,384,092 encoded bytes as prior ON/OFF evidence. Warm trusted Entrance route ack10.7ms, screenshot sampled1174.7ms incl wait/capture, max RAF17.1ms. Night true route and screenshot sampled1235ms maxRAF33.6ms; same canvas, zero additional model traffic for both. Expected blocked external font and two favicon404 only, no observed errors. Browser closed; no mobile or native Maps test, no cellular claim.

**GO locally for exact corrective candidate (labels and performance gate). Do not infer hosted parity or authorize re-promotion.** The orchestrator owns further release approval and actual desktop/native/mobile acceptance. No app/source/assets edits by tester, no production changes. Archive sanitized evidence and same-angle contact sheet only; no private Chrome profile or raw URLs/keys.
