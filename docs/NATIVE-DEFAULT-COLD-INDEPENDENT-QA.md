# Production bare URL cold reproduction
One authorized read-only visit to https://barclayhousemanchestergf.vercel.app/ (bare, no trial/trace flags) on root-confirmed original READY dpl_17tied8YjVM15ppHXdiWiNR5QTn4. Fresh private Chrome browser profile, desktop Iris Xe D3D11 hardware 390x844 DPR2 mobile emulation, 8 logical processors / browser-reported 16 GiB. Not physical device, Wi-Fi/cellular not independently measured, not CPU/GPU utilization. No interaction, reload, retries, credential settings, alias or production source changes. Browser closed.
## Single-run actual timeline
| Event | Time after navigation (s) |
|---|---:|
| First paint | 0.736 |
| First contentful paint (UI, not building) | 0.952 |
| Loading guard first sampled | 1.238 |
| Native GLB range preflight start | 1.735 |
| Range headers | 1.804 |
| Range completion | 1.825 |
| Native GLB full HTTP request start | 21.696 |
| Full headers | 21.895 |
| Full body complete | 22.948 |
| Loading guard last sampled present | 29.683 |
| Native steady event | 30.078 |
| Guard first sampled absent | 30.688 |
| Actual settled visible model screenshot / final wall sample | 31.445 |
The guard appearance/disappearance are bounded samples; first actual project pixels not measured frame-by-frame. Screenshot confirms fully visible original project. Guard interval approximately 29.45s, unlike Colin's video ~3–20s with building ~21s; both establish real wait variation. No claim same network/device.
Preflight-to-full-request wait 19.871s, full transfer 1.253s, full completion-to-steady 7.130s. Biggest measured interval is before full fetch, not transfer. No app append timing in bare production; prior separate authorized diagnostic recorded ~16.27s post-append gap, not a new measurement here. Optimize provider/model scheduling and readiness, keep full visual quality, do not claim poster = interactive model.
## Integrity
Actual original /hybrid/project-side-rear-geometry-v4.glb full HTTP200 expected20,245,304 bytes, range206131072, CDP encoded 20,125,549. 16 Maps JS and 510 Keyhole HTTP200, no auth/quota/failures; favicon404 and known outerCoordinates deprecation warnings. Maps auth/function PASS, initial speed HOLD. Existing black original cartouches still visible; AB/combined candidate not live.
Safe cropped render evidence: run-2026-12-22T16-48-55-179Z/default-crop-proof.png. No private browser profiles or raw logs for archive.

[Actual settled model evidence](native-default-cold-proof.png).
